from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required

from escuela.models import Alumno
from contenido.models import Recurso
from .models import Progreso


@login_required(login_url="admin_login")
def admin_reportes(request):

    es_admin_escuela = request.user.groups.filter(
        name="Administradores de Escuela"
    ).exists()

    if not es_admin_escuela:
        return redirect("admin_login")

    progresos = Progreso.objects.select_related(
        "alumno",
        "alumno__grupo",
        "alumno__nivel",
        "recurso",
        "recurso__modulo"
    ).order_by(
        "alumno__nombre",
        "recurso__orden"
    )

    total_alumnos = Alumno.objects.count()
    total_progresos = Progreso.objects.count()

    total_completados = Progreso.objects.filter(
        estado="completado"
    ).count()

    evaluaciones_con_resultado = Progreso.objects.filter(
        recurso__tipo="evaluacion",
        resultado__isnull=False
    ).count()

    contexto = {
        "progresos": progresos,
        "total_alumnos": total_alumnos,
        "total_progresos": total_progresos,
        "total_completados": total_completados,
        "evaluaciones_con_resultado": evaluaciones_con_resultado,
    }

    return render(
        request,
        "admin_panel/reportes.html",
        contexto
    )