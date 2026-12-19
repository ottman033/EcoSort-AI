"""LangGraph-based deterministic Python orchestrator for the EcoSort AI Agent."""

from __future__ import annotations

from typing import Any, Dict, List, Optional, TypedDict

from langgraph.graph import END, START, StateGraph

from .llm_adapter import get_llm_adapter
from .tools import (
    analyze_user_history,
    classify_waste,
    create_eco_challenge,
    find_recycling_centers,
    generate_recommendations,
    retrieve_recycling_rules,
    save_scan_result,
)

CATEGORY_KEYWORDS = {
    "plastic": ["plastic", "bottle", "pet", "hdpe", "bag", "yogurt", "container", "wrapper"],
    "paper": ["paper", "newspaper", "magazine", "document", "receipt", "office paper"],
    "cardboard": ["cardboard", "carton", "box", "shipping box", "pizza box"],
    "glass": ["glass", "jar", "wine bottle", "glass bottle"],
    "metal": ["metal", "aluminum", "can", "tin", "steel", "foil"],
    "organic": ["organic", "food", "compost", "peel", "scraps", "leaves", "coffee"],
    "electronic": ["electronic", "e-waste", "ewaste", "phone", "laptop", "computer", "cable", "charger"],
    "textile": ["textile", "clothes", "clothing", "shirt", "fabric", "shoes"],
    "batteries": ["battery", "batteries", "lithium", "power bank", "aa", "aaa"],
    "hazardous": ["hazardous", "paint", "bleach", "chemical", "solvent", "aerosol", "bulb", "cfl"],
    "mixed": ["mixed", "trash", "chip bag", "composite"],
}

MOROCCAN_CITIES = [
    "casablanca",
    "rabat",
    "marrakech",
    "tangier",
    "fes",
    "agadir",
    "meknes",
    "oujda",
    "kenitra",
    "tetouan",
]


class AgentState(TypedDict, total=False):
    user: Any
    message: str
    city: str
    scan_id: Optional[int]
    image_file: Any
    intent: str
    detected_category: Optional[str]
    tools_to_run: List[str]
    tool_outputs: Dict[str, Any]
    tools_called: List[str]
    uncertainty_notes: List[str]
    response_text: str


class EcoSortAgentOrchestrator:
    """Stateful LangGraph orchestrator routing queries to validated Python tools."""

    def __init__(self) -> None:
        graph = StateGraph(AgentState)
        graph.add_node("understand_request", self._understand_request)
        graph.add_node("execute_tools", self._execute_tools)
        graph.add_node("synthesize_response", self._synthesize_response)
        graph.add_edge(START, "understand_request")
        graph.add_edge("understand_request", "execute_tools")
        graph.add_edge("execute_tools", "synthesize_response")
        graph.add_edge("synthesize_response", END)
        self._app = graph.compile()

    @staticmethod
    def _extract_category(text: str) -> Optional[str]:
        lower = text.lower()
        for slug, keywords in CATEGORY_KEYWORDS.items():
            for kw in keywords:
                if kw in lower:
                    return slug
        return None

    @staticmethod
    def _extract_city(text: str, default_city: str) -> str:
        lower = text.lower()
        for city in MOROCCAN_CITIES:
            if city in lower:
                return city.title()
        return default_city

    def _understand_request(self, state: AgentState) -> AgentState:
        msg = (state.get("message") or "").strip()
        lower = msg.lower()
        city = self._extract_city(msg, state.get("city") or "")
        category = self._extract_category(msg)

        tools_to_run: List[str] = []
        intent = "general_recycling"

        if state.get("image_file") is not None or state.get("scan_id") is not None:
            tools_to_run.append("classify_waste")
            if state.get("scan_id") is not None:
                tools_to_run.append("save_scan_result")
            intent = "scan_and_guide"

        if any(w in lower for w in ["where", "center", "drop off", "drop-off", "location", "near", "recycle my"]):
            intent = "find_centers"
            tools_to_run.append("find_recycling_centers")
            if category:
                tools_to_run.append("retrieve_recycling_rules")

        if any(w in lower for w in ["analyze", "progress", "history", "statistics", "stats", "report"]):
            intent = "analyze_history"
            tools_to_run.append("analyze_user_history")
            tools_to_run.append("generate_recommendations")

        if any(w in lower for w in ["reduce", "habit", "tip", "recommend", "advice", "challenge"]):
            if intent == "general_recycling":
                intent = "recommendations_and_challenge"
            tools_to_run.append("analyze_user_history")
            tools_to_run.append("generate_recommendations")
            if "challenge" in lower or "reduce" in lower:
                tools_to_run.append("create_eco_challenge")

        if any(w in lower for w in ["can i recycle", "how to recycle", "how do i", "dispose", "rule", "prepare", "sort"]):
            if "retrieve_recycling_rules" not in tools_to_run:
                tools_to_run.append("retrieve_recycling_rules")

        if not tools_to_run:
            if category:
                tools_to_run = ["retrieve_recycling_rules", "generate_recommendations"]
            else:
                tools_to_run = ["analyze_user_history", "generate_recommendations"]

        # Preserve order without duplicates
        deduped = list(dict.fromkeys(tools_to_run))
        return {
            "city": city,
            "detected_category": category,
            "intent": intent,
            "tools_to_run": deduped,
        }

    def _execute_tools(self, state: AgentState) -> AgentState:
        user = state["user"]
        city = state.get("city", "")
        category = state.get("detected_category")
        outputs: Dict[str, Any] = {}
        called: List[str] = []
        uncertainty: List[str] = []

        for tool_name in state.get("tools_to_run", []):
            called.append(tool_name)
            if tool_name == "classify_waste":
                res = classify_waste(
                    user=user,
                    image_file=state.get("image_file"),
                    scan_id=state.get("scan_id"),
                    city=city,
                )
                outputs[tool_name] = res
                if res.get("ok"):
                    category = res["category_slug"]
                    if res.get("confidence_tier") != "high":
                        uncertainty.append(res.get("uncertainty_message", "Classification confidence is not high."))
                else:
                    uncertainty.append(res.get("error", "Classification tool failed."))

            elif tool_name == "save_scan_result" and state.get("scan_id") is not None:
                outputs[tool_name] = save_scan_result(user=user, scan_id=state["scan_id"])

            elif tool_name == "retrieve_recycling_rules":
                if not category:
                    res = {"ok": False, "error": "No waste category was specified or detected in the request."}
                    uncertainty.append("Please name the waste item/material or attach a photo for specific rules.")
                else:
                    res = retrieve_recycling_rules(category_slug=category, city=city)
                    if res.get("ok") and not res.get("has_official_local_regulation"):
                        uncertainty.append(
                            "No official municipal regulation is on file for this area; showing general guidance or demonstration rules only."
                        )
                outputs[tool_name] = res

            elif tool_name == "find_recycling_centers":
                res = find_recycling_centers(material=category, city=city or None)
                outputs[tool_name] = res
                if res.get("count", 0) == 0:
                    uncertainty.append("No matching recycling centers were found for that material/city filter.")
                elif res.get("contains_demo_data"):
                    uncertainty.append("Returned locations include clearly labeled demonstration directory entries.")

            elif tool_name == "analyze_user_history":
                outputs[tool_name] = analyze_user_history(user=user)

            elif tool_name == "generate_recommendations":
                outputs[tool_name] = generate_recommendations(user=user, category_slug=category)

            elif tool_name == "create_eco_challenge":
                outputs[tool_name] = create_eco_challenge(user=user, category_slug=category)

        return {
            "detected_category": category,
            "tool_outputs": outputs,
            "tools_called": called,
            "uncertainty_notes": uncertainty,
        }

    def _synthesize_response(self, state: AgentState) -> AgentState:
        outputs = state.get("tool_outputs", {})
        parts: List[str] = []

        if "classify_waste" in outputs:
            c = outputs["classify_waste"]
            if c.get("ok"):
                parts.append(
                    f"**Waste Identification (Scan #{c['scan_id']})**: Detected **{c['detected_object']}** "
                    f"(material: {c['main_material']}, category: **{c['category_name']}**, "
                    f"confidence: {int(c['confidence_score'] * 100)}% — {c['confidence_tier']})."
                )
            else:
                parts.append(f"**Classification Note**: {c.get('error')}")

        if "retrieve_recycling_rules" in outputs:
            r = outputs["retrieve_recycling_rules"]
            if r.get("ok"):
                rec_label = "Recyclable / Recoverable" if r["recyclable_default"] else "Non-recyclable / Special Handling"
                parts.append(f"**Category Guidance ({r['category_name']})**: {rec_label} (Hazard level: {r['hazard_level']}).")
                for mat in r.get("materials", [])[:1]:
                    if mat.get("preparation_instructions"):
                        parts.append(f"- **Preparation**: {mat['preparation_instructions']}")
                    if mat.get("sorting_instructions"):
                        parts.append(f"- **Sorting**: {mat['sorting_instructions']}")
                    if mat.get("special_disposal_requirements"):
                        parts.append(f"- **Safe Disposal**: {mat['special_disposal_requirements']}")
                for rule in r.get("rules", [])[:2]:
                    parts.append(f"- **[{rule['rule_source_type']}] {rule['title']}**: {rule['instructions']}")
            else:
                parts.append(f"**Recycling Rules**: {r.get('error')}")

        if "find_recycling_centers" in outputs:
            fc = outputs["find_recycling_centers"]
            if fc.get("ok") and fc.get("centers"):
                parts.append(f"**Recycling Centers Found ({fc['count']})**:")
                for center in fc["centers"][:3]:
                    tag = "DEMO DATA" if center["is_demo_data"] else center["verification_status"].upper()
                    parts.append(
                        f"- **{center['name']}** ({center['city']}) [{tag}] — {center['address']} | "
                        f"Hours: {center['opening_hours']} | Phone: {center['contact_phone']}"
                    )
            else:
                parts.append("**Recycling Centers**: No verified or demo centers matched your search criteria.")

        if "analyze_user_history" in outputs:
            hist = outputs["analyze_user_history"]
            if hist.get("ok") and hist.get("has_history"):
                ov = hist["overview"]
                parts.append(
                    f"**Your Activity Analysis**: {ov['total_scans']} classified scan(s) "
                    f"({ov['recyclable_objects']} recyclable/recoverable, {ov['non_recyclable_objects']} non-recyclable), "
                    f"{ov['pickup_requests']['total']} pickup request(s), {ov['waste_reports']['total']} waste report(s)."
                )
                if hist.get("most_frequent_category"):
                    mf = hist["most_frequent_category"]
                    parts.append(f"- Most frequently scanned category: **{mf['category']}** ({mf['count']} scans).")
            elif hist.get("ok"):
                parts.append("**Your Activity Analysis**: No classified scans found yet in your account.")

        if "generate_recommendations" in outputs:
            rec = outputs["generate_recommendations"]
            if rec.get("ok") and rec.get("recommendations"):
                parts.append("**Actionable Recommendations**:")
                for item in rec["recommendations"]:
                    parts.append(f"- {item}")

        if "create_eco_challenge" in outputs:
            ch = outputs["create_eco_challenge"]
            if ch.get("ok"):
                verb = "Already enrolled in" if ch["already_joined"] else "Enrolled you in"
                parts.append(
                    f"**Suggested Eco Challenge**: {verb} **{ch['title']}** ({ch['frequency']}, {ch['points']} pts, "
                    f"mode: {ch['verification_mode']})."
                )

        if state.get("uncertainty_notes"):
            parts.append("**Transparency & Uncertainty Notes**:")
            for note in state["uncertainty_notes"]:
                parts.append(f"- {note}")

        if not parts:
            parts.append(
                "I can help classify waste photos, look up recycling rules, locate drop-off centers, "
                "analyze your scan history, or enroll you in an eco challenge. Tell me what item or question you have!"
            )

        grounded = "\n".join(parts)
        polished = get_llm_adapter().polish_response(
            user_message=state.get("message", ""),
            grounded_summary=grounded,
            tool_outputs=outputs,
        )
        return {"response_text": polished}

    def run(
        self,
        *,
        user,
        message: str,
        city: str = "",
        scan_id: Optional[int] = None,
        image_file=None,
    ) -> Dict[str, Any]:
        """Execute the LangGraph workflow and return structured results."""
        final_state = self._app.invoke(
            {
                "user": user,
                "message": message,
                "city": city,
                "scan_id": scan_id,
                "image_file": image_file,
            }
        )
        return {
            "intent": final_state.get("intent", "general"),
            "detected_category": final_state.get("detected_category"),
            "response": final_state.get("response_text", ""),
            "tools_called": final_state.get("tools_called", []),
            "tool_results": final_state.get("tool_outputs", {}),
            "uncertainty_notes": final_state.get("uncertainty_notes", []),
        }


_ORCHESTRATOR = EcoSortAgentOrchestrator()


def run_environmental_agent(**kwargs) -> Dict[str, Any]:
    """Run the singleton LangGraph EcoSort environmental agent."""
    return _ORCHESTRATOR.run(**kwargs)
