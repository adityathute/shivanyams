from django.urls import path

from .views import PluginView

urlpatterns = [
    path("health/", PluginView.as_view(action="health")),
    path("categories/", PluginView.as_view(action="categories")),
    path("search/", PluginView.as_view(action="search")),
    path("latest/", PluginView.as_view(action="latest")),
    path("posts/<str:kind>/<slug:slug>/", PluginView.as_view(action="detail")),
    path("jobs/open/", PluginView.as_view(action="open")),
    path("important-links/", PluginView.as_view(action="links")),
]
