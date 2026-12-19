"""Interchangeable LLM provider abstraction for optional natural-language polishing.

The agent executes all factual tool calls deterministically in Python first.
When an external LLM provider is configured via environment variables, it may
only rephrase tool-verified outputs without inventing regulations, centers, or metrics.
"""

from __future__ import annotations

import json
import logging
import os
import urllib.error
import urllib.request
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)


class BaseLLMAdapter(ABC):
    """Abstract interface for interchangeable LLM response synthesis."""

    provider_name: str = "base"

    @abstractmethod
    def polish_response(self, user_message: str, grounded_summary: str, tool_outputs: Dict[str, Any]) -> str:
        """Synthesize a clear response strictly from grounded Python tool outputs."""


class DeterministicLocalAdapter(BaseLLMAdapter):
    """Zero-external-API deterministic Python synthesizer (default)."""

    provider_name = "deterministic_python"

    def polish_response(self, user_message: str, grounded_summary: str, tool_outputs: Dict[str, Any]) -> str:
        return grounded_summary


class OpenAICompatibleAdapter(BaseLLMAdapter):
    """Optional OpenAI-compatible chat completion adapter."""

    provider_name = "openai"

    def __init__(self, api_key: str, model: str = "gpt-4o-mini", base_url: str = "https://api.openai.com/v1") -> None:
        self.api_key = api_key
        self.model = model
        self.base_url = base_url.rstrip("/")

    def polish_response(self, user_message: str, grounded_summary: str, tool_outputs: Dict[str, Any]) -> str:
        if not self.api_key:
            return grounded_summary
        payload = {
            "model": self.model,
            "temperature": 0.2,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are EcoSort AI. Rephrase the verified Python tool results clearly for the citizen. "
                        "NEVER invent recycling centers, local rules, statistics, or CO2 numbers not present in the facts."
                    ),
                },
                {
                    "role": "user",
                    "content": f"Question: {user_message}\n\nVerified Python Tool Summary:\n{grounded_summary}",
                },
            ],
        }
        req = urllib.request.Request(
            f"{self.base_url}/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {self.api_key}"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["choices"][0]["message"]["content"].strip() or grounded_summary
        except (urllib.error.URLError, KeyError, IndexError, ValueError) as exc:
            logger.warning("LLM provider '%s' unavailable (%s); falling back to deterministic output.", self.provider_name, exc)
            return grounded_summary


class GeminiAdapter(BaseLLMAdapter):
    """Optional Google Gemini REST adapter."""

    provider_name = "gemini"

    def __init__(self, api_key: str, model: str = "gemini-2.0-flash") -> None:
        self.api_key = api_key
        self.model = model

    def polish_response(self, user_message: str, grounded_summary: str, tool_outputs: Dict[str, Any]) -> str:
        if not self.api_key:
            return grounded_summary
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
        payload = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": (
                                "Rephrase this verified EcoSort Python tool summary clearly without inventing any "
                                f"facts, centers, or regulations.\n\nUser: {user_message}\n\nFacts:\n{grounded_summary}"
                            )
                        }
                    ]
                }
            ]
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["candidates"][0]["content"]["parts"][0]["text"].strip() or grounded_summary
        except (urllib.error.URLError, KeyError, IndexError, ValueError) as exc:
            logger.warning("LLM provider '%s' unavailable (%s); falling back to deterministic output.", self.provider_name, exc)
            return grounded_summary


def get_llm_adapter(provider: Optional[str] = None) -> BaseLLMAdapter:
    """Factory returning the configured interchangeable LLM adapter."""
    selected = (provider or os.getenv("LLM_PROVIDER", "none")).strip().lower()
    if selected == "openai":
        key = os.getenv("OPENAI_API_KEY", "")
        if key:
            return OpenAICompatibleAdapter(api_key=key)
    elif selected == "gemini":
        key = os.getenv("GEMINI_API_KEY", "")
        if key:
            return GeminiAdapter(api_key=key)
    return DeterministicLocalAdapter()
