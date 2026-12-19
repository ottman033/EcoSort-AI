"""URL routes for AI assistant endpoints."""

from django.urls import path

from .views import AgentChatView, AgentHistoryView

urlpatterns = [
    path("chat/", AgentChatView.as_view(), name="agent-chat"),
    path("history/", AgentHistoryView.as_view(), name="agent-history"),
]
