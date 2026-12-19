"""Python-driven UI schema and choice metadata endpoint for thin React presentation."""

from __future__ import annotations

from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.marketplace.models import MaterialOffer
from apps.pickups.models import PickupRequest
from apps.recycling.models import RecyclingRule, WasteCategory
from apps.reports.models import WasteProblemReport


def _choices_to_options(choices) -> list[dict[str, str]]:
    return [{"value": str(val), "label": str(label)} for val, label in choices]


class UISchemaView(APIView):
    """Return canonical Python form schemas, enum choices, and suggested prompts for the React UI."""

    permission_classes = [AllowAny]

    def get(self, request):
        categories = [
            {"value": str(c.id), "slug": c.slug, "label": c.name}
            for c in WasteCategory.objects.all().order_by("name")
        ]
        return Response(
            {
                "categories": categories,
                "choices": {
                    "pickup_request_types": _choices_to_options(PickupRequest.RequestType.choices),
                    "pickup_units": _choices_to_options(PickupRequest.Unit.choices),
                    "pickup_statuses": _choices_to_options(PickupRequest.Status.choices),
                    "report_types": _choices_to_options(WasteProblemReport.ReportType.choices),
                    "report_urgencies": _choices_to_options(WasteProblemReport.Urgency.choices),
                    "report_statuses": _choices_to_options(WasteProblemReport.Status.choices),
                    "offer_transfer_modes": _choices_to_options(MaterialOffer.TransferMode.choices),
                    "rule_source_types": _choices_to_options(RecyclingRule.SourceType.choices),
                },
                "suggested_assistant_prompts": [
                    "Can I recycle a plastic bottle in Casablanca?",
                    "Where can I recycle my old batteries in Casablanca?",
                    "How can I reduce the amount of plastic I produce?",
                    "Analyze my environmental progress",
                ],
                "forms": {
                    "pickup": [
                        {"name": "category", "label": "Waste Category", "type": "select", "options": categories, "required": True},
                        {"name": "request_type", "label": "Request Type", "type": "select", "options": _choices_to_options(PickupRequest.RequestType.choices), "required": True},
                        {"name": "quantity", "label": "Quantity", "type": "number", "step": "0.1", "min": "0.1", "required": True},
                        {"name": "unit", "label": "Unit", "type": "select", "options": _choices_to_options(PickupRequest.Unit.choices), "required": True},
                        {"name": "city", "label": "City", "type": "text", "required": True},
                        {"name": "pickup_address", "label": "Pickup Address", "type": "text", "required": True},
                        {"name": "preferred_window", "label": "Preferred Window", "type": "text", "required": False},
                        {"name": "instructions", "label": "Notes", "type": "textarea", "required": False},
                    ],
                    "report": [
                        {"name": "report_type", "label": "Problem Type", "type": "select", "options": _choices_to_options(WasteProblemReport.ReportType.choices), "required": True},
                        {"name": "title", "label": "Short Title", "type": "text", "required": True},
                        {"name": "description", "label": "Description", "type": "textarea", "required": True},
                        {"name": "city", "label": "City", "type": "text", "required": True},
                        {"name": "area_name", "label": "Area / Neighborhood", "type": "text", "required": False},
                        {"name": "urgency", "label": "Urgency", "type": "select", "options": _choices_to_options(WasteProblemReport.Urgency.choices), "required": True},
                    ],
                    "offer": [
                        {"name": "category", "label": "Material Category", "type": "select", "options": categories, "required": True},
                        {"name": "title", "label": "Listing Title", "type": "text", "required": True},
                        {"name": "quantity", "label": "Quantity", "type": "number", "step": "0.1", "min": "0.1", "required": True},
                        {"name": "unit", "label": "Unit", "type": "text", "required": True},
                        {"name": "city", "label": "City", "type": "text", "required": True},
                        {"name": "transfer_mode", "label": "Transfer Mode", "type": "select", "options": _choices_to_options(MaterialOffer.TransferMode.choices), "required": True},
                        {"name": "condition_notes", "label": "Condition Notes", "type": "textarea", "required": False},
                    ],
                },
            }
        )
