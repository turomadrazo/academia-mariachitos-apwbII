from django.contrib import admin
from django.urls import path

from usuarios import views
from contenido import views as contenido_views
from progreso import views as progreso_views


urlpatterns = [
    path("acamari/avatar/", views.alumno_avatar, name="alumno_avatar"),

    # =====================================================
    # ALUMNO
    # =====================================================

    path(
        "",
        views.alumno_login,
        name="alumno_login"
    ),

    path(
        "acamari/",
        views.acamari,
        name="acamari"
    ),

    path(
        "acamari/recurso/<int:recurso_id>/",
        views.alumno_recurso,
        name="alumno_recurso"
    ),

    path("acamari/recurso/<int:recurso_id>/musirama/guardar/", views.guardar_musirama, name="guardar_musirama"),

    path(
        "acamari/recurso/<int:recurso_id>/completar/",
        views.completar_recurso,
        name="completar_recurso"
    ),

    path(
        "acamari/logout/",
        views.alumno_logout,
        name="alumno_logout"
    ),


    # =====================================================
    # ADMINISTRADOR TÉCNICO DJANGO
    # =====================================================

    path(
        "django-admin/",
        admin.site.urls
    ),


    # =====================================================
    # ADMINISTRADOR DE ESCUELA
    # =====================================================

    path(
        "admin/",
        views.admin_login,
        name="admin_login"
    ),

    path(
        "admin/logout/",
        views.admin_logout,
        name="admin_logout"
    ),

    path(
        "admin/dashboard/",
        views.admin_dashboard,
        name="admin_dashboard"
    ),

    path(
        "admin/profesores/",
        views.admin_profesores,
        name="admin_profesores"
    ),

    path(
        "admin/alumnos/",
        views.admin_alumnos,
        name="admin_alumnos"
    ),

    path(
        "admin/grupos/",
        views.admin_grupos,
        name="admin_grupos"
    ),

    path(
        "admin/contenido/",
        contenido_views.admin_contenido,
        name="admin_contenido"
    ),

    path(
        "admin/reportes/",
        progreso_views.admin_reportes,
        name="admin_reportes"
    ),

]