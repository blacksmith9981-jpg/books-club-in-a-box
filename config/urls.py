from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("accounts.urls")),
    path("api/", include("books.urls")),
    path("api/", include("clubs.urls")),
    path("api/", include("discussions.urls")),
    path("api/", include("reviews.urls")),
    path("api/", include("readinglist.urls")),
]
