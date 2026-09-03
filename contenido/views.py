from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required

from escuela.models import Nivel
from .models import Modulo, Recurso


@login_required(login_url="admin_login")
def admin_contenido(request):

    es_admin_escuela = request.user.groups.filter(
        name="Administradores de Escuela"
    ).exists()

    if not es_admin_escuela:
        return redirect("admin_login")

    niveles = Nivel.objects.prefetch_related(
        "modulos__recursos"
    ).all()

    contexto = {
        "niveles": niveles,
        "total_niveles": Nivel.objects.count(),
        "total_modulos": Modulo.objects.count(),
        "total_recursos": Recurso.objects.count(),
    }

    return render(
        request,
        "admin_panel/contenido.html",
        contexto
    )