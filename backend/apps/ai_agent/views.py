"""Views and serializers for the Autonomous AI Environmental Agent."""

from __future__ import annotations

from rest_framework import generics, permissions, serializers, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from ai.agents.orchestrator import run_environmental_agent
from apps.common import IsNotRestricted

from .models import AgentInteraction


class AgentInteractionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgentInteraction
        fields = [
            "id",
            "session_id",
            "user_message",
            "agent_response",
            "intent",
            "tools_called",
            "tool_results",
            "uncertainty_notes",
            "created_at",
        ]


class AgentChatView(APIView):
    """Execute the Python LangGraph agent with real tool calls and persist the trace."""

    parser_classes = [JSONParser, MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def post(self, request):
        message = (request.data.get("message") or "").strip()
        if not message:
            return Response({"detail": "message is required."}, status=status.HTTP_400_BAD_REQUEST)

        session_id = (request.data.get("session_id") or "default").strip()[:64]
        city = (request.data.get("city") or getattr(request.user.profile, "city", "") or "").strip()
        scan_id_raw = request.data.get("scan_id")
        scan_id = None
        if scan_id_raw not in {None, ""}:
            try:
                scan_id = int(scan_id_raw)
            except ValueError:
                return Response({"detail": "Invalid scan_id."}, status=status.HTTP_400_BAD_REQUEST)

        image_file = request.FILES.get("image")
        output = run_environmental_agent(
            user=request.user,
            message=message,
            city=city,
            scan_id=scan_id,
            image_file=image_file,
        )

        interaction = AgentInteraction.objects.create(
            user=request.user,
            session_id=session_id,
            user_message=message,
            agent_response=output["response"],
            intent=output["intent"],
            tools_called=output["tools_called"],
            tool_results=output["tool_results"],
            uncertainty_notes=output["uncertainty_notes"],
        )
        return Response(AgentInteractionSerializer(interaction).data, status=status.HTTP_201_CREATED)


class AgentHistoryView(generics.ListAPIView):
    """Retrieve the authenticated user's agent interaction history."""

    serializer_class = AgentInteractionSerializer

    def get_queryset(self):
        qs = AgentInteraction.objects.filter(user=self.request.user)
        session_id = self.request.query_params.get("session_id")
        if session_id:
            qs = qs.filter(session_id=session_id)
        return qs
