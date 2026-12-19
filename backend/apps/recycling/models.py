"""Models for waste categories, materials, and geographically scoped recycling rules."""

from __future__ import annotations

from django.db import models


class WasteCategory(models.Model):
    """Canonical waste category (12 standard categories supported by EcoSort AI)."""

    class HazardLevel(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High / Hazardous"

    slug = models.SlugField(max_length=60, unique=True)
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, default="")
    recyclable_default = models.BooleanField(default=True)
    hazard_level = models.CharField(max_length=20, choices=HazardLevel.choices, default=HazardLevel.LOW)
    sorting_bin_color = models.CharField(max_length=40, blank=True, default="")
    icon_name = models.CharField(max_length=50, blank=True, default="recycle")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "Waste categories"

    def __str__(self) -> str:
        return self.name


class WasteMaterial(models.Model):
    """Specific material under a waste category with preparation and disposal notes."""

    slug = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=120)
    category = models.ForeignKey(WasteCategory, on_delete=models.CASCADE, related_name="materials")
    description = models.TextField()
    recyclable = models.BooleanField(default=True)
    preparation_instructions = models.TextField(blank=True, default="")
    sorting_instructions = models.TextField(blank=True, default="")
    common_mistakes = models.TextField(blank=True, default="")
    environmental_recommendations = models.TextField(blank=True, default="")
    special_disposal_requirements = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["category__name", "name"]
        indexes = [models.Index(fields=["category", "name"])]

    def __str__(self) -> str:
        return f"{self.name} ({self.category.name})"


class RecyclingRule(models.Model):
    """Recycling rule separating general advice, official local rules, and demonstration rules."""

    class SourceType(models.TextChoices):
        GENERAL_GUIDANCE = "general_guidance", "General Recycling Guidance"
        OFFICIAL_LOCAL = "official_local", "Official Local Regulation"
        DEMO = "demo", "Demonstration / Sample Rule"

    category = models.ForeignKey(WasteCategory, on_delete=models.CASCADE, related_name="rules")
    material = models.ForeignKey(
        WasteMaterial, on_delete=models.SET_NULL, null=True, blank=True, related_name="rules"
    )
    title = models.CharField(max_length=180)
    city = models.CharField(max_length=100, blank=True, default="", db_index=True)
    region = models.CharField(max_length=100, blank=True, default="")
    rule_source_type = models.CharField(
        max_length=30,
        choices=SourceType.choices,
        default=SourceType.GENERAL_GUIDANCE,
        db_index=True,
    )
    source_attribution = models.CharField(max_length=255, blank=True, default="")
    instructions = models.TextField()
    preparation_steps = models.TextField(blank=True, default="")
    prohibited_items = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["category__name", "city", "title"]
        indexes = [
            models.Index(fields=["category", "city", "rule_source_type"]),
        ]

    def __str__(self) -> str:
        loc = self.city or "General"
        return f"[{self.rule_source_type}] {self.title} ({loc})"
