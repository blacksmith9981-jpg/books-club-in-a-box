from django.contrib import admin
from .models import Comment, Discussion

admin.site.register(Discussion)
admin.site.register(Comment)
