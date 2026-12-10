from functools import wraps
from django.db.models import Prefetch
from django.db import transaction

from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.urls import reverse
from django.views.decorators.http import require_POST

from escuela.models import Profesor, Alumno, Grupo, Nivel
from escuela.avatares import AVATARES_INICIALES
from escuela.temas import COLORES_HEADER
from contenido.models import Modulo, Recurso
from progreso.models import Progreso, PartidaMusirama


# =========================================================
# DECORADOR: SOLO ALUMNOS
# =========================================================

def alumno_required(view_func):

    @wraps(view_func)
    @login_required(login_url="alumno_login")
    def wrapper(request, *args, **kwargs):

        try:

            alumno = Alumno.objects.select_related(
                "grupo",
                "nivel"
            ).get(
                usuario=request.user
            )

        except Alumno.DoesNotExist:

            logout(request)

            return redirect(
                "alumno_login"
            )

        request.alumno = alumno

        return view_func(
            request,
            *args,
            **kwargs
        )

    return wrapper


# =========================================================
# AUXILIAR: RECURSO DESBLOQUEADO
# =========================================================

def recurso_desbloqueado(alumno, recurso):

    if alumno.nivel is None:

        return False

    if recurso.modulo.nivel_id != alumno.nivel_id:

        return False


    modulos = list(
        Modulo.objects.filter(
            nivel=alumno.nivel
        ).prefetch_related(
            "recursos"
        ).order_by(
            "orden"
        )
    )


    for modulo in modulos:

        recursos = list(
            modulo.recursos.all().order_by(
                "orden"
            )
        )


        for recurso_actual in recursos:

            if recurso_actual.id == recurso.id:

                return True


            completado = Progreso.objects.filter(
                alumno=alumno,
                recurso=recurso_actual,
                estado="completado"
            ).exists()


            if not completado:

                return False


    return False


# =========================================================
# LOGIN ALUMNO
# =========================================================

def alumno_login(request):

    error = None


    if request.user.is_authenticated:

        if Alumno.objects.filter(
            usuario=request.user
        ).exists():

            return redirect(
                "acamari"
            )


    if request.method == "POST":

        username = request.POST.get(
            "username"
        )

        password = request.POST.get(
            "password"
        )


        usuario = authenticate(
            request,
            username=username,
            password=password
        )


        if usuario is not None:

            existe_alumno = Alumno.objects.filter(
                usuario=usuario
            ).exists()


            if existe_alumno:

                login(
                    request,
                    usuario
                )

                return redirect(
                    "acamari"
                )


            else:

                error = (
                    "Este usuario no tiene acceso "
                    "como alumno."
                )


        else:

            error = (
                "Usuario o contraseña incorrectos."
            )


    return render(
        request,
        "alumno/login.html",
        {
            "error": error
        }
    )


# =========================================================
# ACAMARI
# =========================================================

@alumno_required
def acamari(request):

    alumno = request.alumno

    modulos = []


    if alumno.nivel:

        modulos = list(
            Modulo.objects.filter(
                nivel=alumno.nivel
            ).prefetch_related(
                Prefetch("recursos", queryset=Recurso.objects.order_by("orden"), to_attr="recursos_ordenados")
            ).order_by(
                "orden"
            )
        )


    # =====================================================
    # PROGRESO
    # =====================================================

    progresos = Progreso.objects.filter(
        alumno=alumno
    )


    progreso_por_recurso = {
        progreso.recurso_id: progreso
        for progreso in progresos
    }


    total_recursos = 0

    total_completados = 0

    puede_continuar = True


    # =====================================================
    # MÓDULOS
    # =====================================================

    for modulo in modulos:

        recursos = list(
            modulo.recursos_ordenados
        )


        recursos_ui = []


        # =================================================
        # RECURSOS
        # =================================================

        for recurso in recursos:

            total_recursos += 1


            progreso = progreso_por_recurso.get(
                recurso.id
            )


            completado = (
                progreso is not None
                and progreso.estado == "completado"
            )


            if completado:

                total_completados += 1

                estado = "completado"

                disponible = True


            elif puede_continuar:

                estado = "disponible"

                disponible = True


            else:

                estado = "bloqueado"

                disponible = False


            # =============================================
            # TIPO VISUAL
            # =============================================

            if recurso.tipo in [
                "video",
                "aprendizaje",
            ]:

                tipo_ui = "aprendizaje"

                nombre_seccion = "Aprendizaje"

                icono = "▶"


            elif recurso.tipo in [
                "juego",
                "practica",
            ]:

                tipo_ui = "practica"

                nombre_seccion = "Práctica"

                icono = "🎮"


            else:

                tipo_ui = "evaluacion"

                nombre_seccion = "Evaluación"

                icono = "★"


            # =============================================
            # URL DEL RECURSO
            # =============================================

            if (
                disponible
                and recurso.tipo in [
                    "video",
                    "aprendizaje",
                    "juego",
                    "practica",
                    "evaluacion",
                ]
            ):

                url_recurso = reverse(
                    "alumno_recurso",
                    args=[recurso.id]
                )

                es_interno = True


            elif disponible:

                url_recurso = recurso.url

                es_interno = False


            else:

                url_recurso = "#"

                es_interno = False


            recursos_ui.append(
                {
                    "id":
                        recurso.id,

                    "titulo":
                        recurso.titulo,

                    "tipo":
                        recurso.tipo,

                    "tipo_ui":
                        tipo_ui,

                    "nombre_seccion":
                        nombre_seccion,

                    "icono":
                        icono,

                    "estado":
                        estado,

                    "disponible":
                        disponible,

                    "url":
                        url_recurso,

                    "es_interno":
                        es_interno,

                    "resultado":
                        (
                            progreso.resultado
                            if progreso
                            else None
                        ),
                }
            )


            # =============================================
            # AVANCE SECUENCIAL
            # =============================================

            if not completado:

                puede_continuar = False


        # =================================================
        # SECCIONES
        # =================================================

        secciones_ui = []


        grupos_secciones = [

            (
                "Aprendizaje",
                "aprendizaje"
            ),

            (
                "Práctica",
                "practica"
            ),

            (
                "Evaluación",
                "evaluacion"
            ),

        ]


        for nombre_seccion, tipo_seccion in grupos_secciones:

            recursos_seccion = [

                recurso_ui

                for recurso_ui in recursos_ui

                if recurso_ui["tipo_ui"] == tipo_seccion

            ]


            if recursos_seccion:

                secciones_ui.append(
                    {
                        "nombre":
                            nombre_seccion,

                        "tipo":
                            tipo_seccion,

                        "recursos":
                            recursos_seccion,
                    }
                )


        modulo.secciones_ui = secciones_ui

        modulo.recursos_ui = recursos_ui


        # =================================================
        # ESTADO GENERAL DEL MÓDULO
        # =================================================

        if not recursos:

            if puede_continuar:

                modulo.estado_ui = "en_progreso"
                modulo.disponible_ui = True

                puede_continuar = False

            else:

                modulo.estado_ui = "bloqueado"
                modulo.disponible_ui = False

        else:

            todos_completados = all(

                recurso_ui["estado"] == "completado"

                for recurso_ui in recursos_ui

            )


            alguno_disponible = any(

                recurso_ui["estado"] in [
                    "disponible",
                    "completado",
                ]

                for recurso_ui in recursos_ui

            )


            if todos_completados:

                modulo.estado_ui = "completado"

                modulo.disponible_ui = True


            elif alguno_disponible:

                modulo.estado_ui = "en_progreso"

                modulo.disponible_ui = True


            else:

                modulo.estado_ui = "bloqueado"

                modulo.disponible_ui = False


    # =====================================================
    # PORCENTAJE DEL NIVEL
    # =====================================================

    porcentaje = 0

    total_modulos = len(modulos)


    if total_modulos > 0:

        porcentaje_modulo = (
            100 / total_modulos
        )


        porcentaje_acumulado = 0


        for modulo in modulos:

            recursos_modulo = list(
                modulo.recursos_ordenados
            )


            total_recursos_modulo = len(
                recursos_modulo
            )


            if total_recursos_modulo == 0:

                continue


            completados_modulo = 0


            for recurso in recursos_modulo:

                progreso = progreso_por_recurso.get(
                    recurso.id
                )


                if (
                    progreso
                    and progreso.estado == "completado"
                ):

                    completados_modulo += 1


            porcentaje_acumulado += (
                completados_modulo
                / total_recursos_modulo
            ) * porcentaje_modulo


        porcentaje = round(
            porcentaje_acumulado
        )


    contexto = {
        "avatares": AVATARES_INICIALES,
        "colores_header": COLORES_HEADER,
        "avatar_actual": next((a for a in AVATARES_INICIALES if a["id"] == alumno.avatar), AVATARES_INICIALES[0]),

        "alumno":
            alumno,

        "modulos":
            modulos,

        "total_recursos":
            total_recursos,

        "total_completados":
            total_completados,

        "porcentaje":
            porcentaje,

    }


    return render(
        request,
        "alumno/acamari.html",
        contexto
    )


# =========================================================
# RECURSO DEL ALUMNO
# =========================================================

@alumno_required
def alumno_recurso(request, recurso_id):

    alumno = request.alumno


    recurso = get_object_or_404(
        Recurso.objects.select_related(
            "modulo",
            "modulo__nivel"
        ),
        id=recurso_id
    )


    # =====================================================
    # SEGURIDAD POR NIVEL
    # =====================================================

    if (
        alumno.nivel is None
        or recurso.modulo.nivel_id
        != alumno.nivel_id
    ):

        return redirect(
            "acamari"
        )


    # =====================================================
    # SEGURIDAD POR SECUENCIA
    # =====================================================

    if not recurso_desbloqueado(
        alumno,
        recurso
    ):

        return redirect(
            "acamari"
        )


    progreso = Progreso.objects.filter(
        alumno=alumno,
        recurso=recurso
    ).first()


    contexto = {

        "alumno":
            alumno,

        "recurso":
            recurso,

        "progreso":
            progreso,

    }


    # =====================================================
    # VIDEO
    # =====================================================

    if recurso.tipo in [
        "video",
        "aprendizaje",
    ]:

        return render(
            request,
            "alumno/recurso.html",
            contexto
        )


    # =====================================================
    # JUEGO
    # =====================================================

    if recurso.tipo in [
        "juego",
        "practica",
    ]:
        if recurso.orden == 3 and recurso.modulo.orden == 1:
            partida = PartidaMusirama.objects.filter(alumno=alumno, recurso=recurso).first()
            contexto["musirama_ronda"] = partida.ronda_pendiente if partida else 0

        if recurso.modulo.orden == 1 and recurso.orden == 4:
            return render(request, "alumno/juego_canastas.html", contexto)
        return render(
            request,
            "alumno/juego_todo_suena.html" if recurso.orden == 3 and recurso.modulo.orden == 1 else "alumno/juego_sonido.html",
            contexto
        )


    # =====================================================
    # EVALUACIÓN
    # =====================================================

    if recurso.tipo == "evaluacion":

        return render(
            request,
            "alumno/evaluacion_libro.html" if recurso.modulo.orden == 1 else "alumno/evaluacion.html",
            contexto
        )


    return redirect(
        "acamari"
    )


# =========================================================
# COMPLETAR RECURSO
# =========================================================

@alumno_required
@require_POST
def completar_recurso(request, recurso_id):

    alumno = request.alumno


    recurso = get_object_or_404(
        Recurso.objects.select_related(
            "modulo",
            "modulo__nivel"
        ),
        id=recurso_id
    )


    # =====================================================
    # SEGURIDAD POR NIVEL
    # =====================================================

    if (
        alumno.nivel is None
        or recurso.modulo.nivel_id
        != alumno.nivel_id
    ):

        return JsonResponse(
            {
                "ok": False,
                "error": "Recurso no disponible."
            },
            status=403
        )


    # =====================================================
    # SEGURIDAD POR SECUENCIA
    # =====================================================

    if not recurso_desbloqueado(
        alumno,
        recurso
    ):

        return JsonResponse(
            {
                "ok": False,
                "error": "El recurso todavía está bloqueado."
            },
            status=403
        )


    # =====================================================
    # EVALUACIÓN
    # =====================================================

    if recurso.tipo == "evaluacion":

        try:

            resultado = float(
                request.POST.get(
                    "resultado",
                    0
                )
            )

        except (TypeError, ValueError):

            resultado = 0


        resultado = max(
            0,
            min(
                100,
                resultado
            )
        )


        progreso, creado = Progreso.objects.get_or_create(
            alumno=alumno,
            recurso=recurso
        )


        # Conservamos el mejor resultado obtenido.

        mejor_resultado = resultado


        if progreso.resultado is not None:

            mejor_resultado = max(
                progreso.resultado,
                resultado
            )


        progreso.resultado = mejor_resultado


        # Solamente se completa al obtener 100.

        if mejor_resultado >= 100:

            progreso.estado = "completado"

        else:

            progreso.estado = "pendiente"


        progreso.save()


        return JsonResponse(
            {
                "ok": True,
                "resultado": resultado,
                "mejor_resultado": mejor_resultado,
                "completado": (
                    progreso.estado
                    == "completado"
                ),
            }
        )


    # =====================================================
    # VIDEO O JUEGO
    # =====================================================

    Progreso.objects.update_or_create(
        alumno=alumno,
        recurso=recurso,
        defaults={
            "estado": "completado"
        }
    )


    return JsonResponse(
        {
            "ok": True,
            "recurso_id": recurso.id,
            "estado": "completado"
        }
    )


# =========================================================
# LOGOUT ALUMNO
# =========================================================

def alumno_logout(request):

    logout(request)

    return redirect(
        "alumno_login"
    )


# =========================================================
# DECORADOR: SOLO ADMINISTRADORES DE ESCUELA
# =========================================================

def admin_escuela_required(view_func):

    @wraps(view_func)
    @login_required(login_url="admin_login")
    def wrapper(request, *args, **kwargs):

        es_admin_escuela = request.user.groups.filter(
            name="Administradores de Escuela"
        ).exists()


        if not es_admin_escuela:

            logout(request)

            return redirect(
                "admin_login"
            )


        return view_func(
            request,
            *args,
            **kwargs
        )


    return wrapper


# =========================================================
# LOGIN ADMINISTRADOR
# =========================================================

def admin_login(request):

    error = None


    if request.user.is_authenticated:

        es_admin_escuela = request.user.groups.filter(
            name="Administradores de Escuela"
        ).exists()


        if es_admin_escuela:

            return redirect(
                "admin_dashboard"
            )


    if request.method == "POST":

        correo = request.POST.get(
            "correo"
        )

        password = request.POST.get(
            "password"
        )


        try:

            usuario = User.objects.get(
                email=correo
            )


            usuario_autenticado = authenticate(
                request,
                username=usuario.username,
                password=password
            )


            if usuario_autenticado is not None:

                es_admin_escuela = (
                    usuario_autenticado
                    .groups
                    .filter(
                        name="Administradores de Escuela"
                    )
                    .exists()
                )


                if es_admin_escuela:

                    login(
                        request,
                        usuario_autenticado
                    )


                    return redirect(
                        "admin_dashboard"
                    )


                error = (
                    "Este usuario no tiene acceso "
                    "como administrador de escuela."
                )


            else:

                error = (
                    "Correo o contraseña incorrectos."
                )


        except User.DoesNotExist:

            error = (
                "Correo o contraseña incorrectos."
            )


    return render(
        request,
        "admin_panel/login.html",
        {
            "error": error
        }
    )


# =========================================================
# LOGOUT ADMINISTRADOR
# =========================================================

def admin_logout(request):

    logout(request)

    return redirect(
        "admin_login"
    )


# =========================================================
# DASHBOARD
# =========================================================

@admin_escuela_required
def admin_dashboard(request):

    contexto = {

        "total_profesores":
            Profesor.objects.count(),

        "total_alumnos":
            Alumno.objects.count(),

        "total_grupos":
            Grupo.objects.count(),

        "total_niveles":
            Nivel.objects.count(),

    }


    return render(
        request,
        "admin_panel/dashboard.html",
        contexto
    )


# =========================================================
# PROFESORES
# =========================================================

@admin_escuela_required
def admin_profesores(request):

    error = None
    mensaje = None
    profesor_editar = None


    if request.method == "POST":

        accion = request.POST.get(
            "accion"
        )


        if accion == "crear":

            nombre = request.POST.get(
                "nombre"
            )

            correo = request.POST.get(
                "correo"
            )

            username = request.POST.get(
                "username"
            )

            password = request.POST.get(
                "password"
            )

            password2 = request.POST.get(
                "password2"
            )


            if password != password2:

                error = (
                    "Las contraseñas no coinciden."
                )


            elif User.objects.filter(
                username=username
            ).exists():

                error = (
                    "El nombre de usuario ya existe."
                )


            elif User.objects.filter(
                email=correo
            ).exists():

                error = (
                    "Ya existe un usuario con ese correo."
                )


            elif Profesor.objects.filter(
                correo=correo
            ).exists():

                error = (
                    "Ya existe un profesor con ese correo."
                )


            else:

                usuario = User.objects.create_user(
                    username=username,
                    email=correo,
                    password=password
                )


                Profesor.objects.create(
                    nombre=nombre,
                    correo=correo,
                    usuario=usuario
                )


                mensaje = (
                    "Profesor registrado correctamente."
                )


        elif accion == "editar":

            profesor_id = request.POST.get(
                "profesor_id"
            )

            nombre = request.POST.get(
                "nombre"
            )

            correo = request.POST.get(
                "correo"
            )

            username = request.POST.get(
                "username"
            )

            password = request.POST.get(
                "password"
            )

            password2 = request.POST.get(
                "password2"
            )


            try:

                profesor = Profesor.objects.get(
                    id=profesor_id
                )

                usuario = profesor.usuario


                if (
                    password
                    and password != password2
                ):

                    error = (
                        "Las contraseñas no coinciden."
                    )


                elif Profesor.objects.filter(
                    correo=correo
                ).exclude(
                    id=profesor.id
                ).exists():

                    error = (
                        "Ya existe otro profesor "
                        "con ese correo."
                    )


                elif (
                    usuario
                    and User.objects.filter(
                        username=username
                    ).exclude(
                        id=usuario.id
                    ).exists()
                ):

                    error = (
                        "El nombre de usuario ya existe."
                    )


                elif (
                    usuario
                    and User.objects.filter(
                        email=correo
                    ).exclude(
                        id=usuario.id
                    ).exists()
                ):

                    error = (
                        "Ya existe otro usuario "
                        "con ese correo."
                    )


                elif (
                    usuario is None
                    and User.objects.filter(
                        username=username
                    ).exists()
                ):

                    error = (
                        "El nombre de usuario ya existe."
                    )


                elif (
                    usuario is None
                    and not password
                ):

                    error = (
                        "Debes indicar una contraseña "
                        "para crear el acceso del profesor."
                    )


                else:

                    profesor.nombre = nombre

                    profesor.correo = correo


                    if usuario:

                        usuario.username = username

                        usuario.email = correo


                        if password:

                            usuario.set_password(
                                password
                            )


                        usuario.save()


                    else:

                        usuario = User.objects.create_user(
                            username=username,
                            email=correo,
                            password=password
                        )

                        profesor.usuario = usuario


                    profesor.save()


                    mensaje = (
                        "Profesor actualizado correctamente."
                    )


            except Profesor.DoesNotExist:

                error = (
                    "El profesor no existe."
                )


        elif accion == "eliminar":

            profesor_id = request.POST.get(
                "profesor_id"
            )


            try:

                profesor = Profesor.objects.get(
                    id=profesor_id
                )


                if profesor.grupo_set.exists():

                    error = (
                        f"No se puede eliminar a "
                        f"{profesor.nombre} porque tiene "
                        "grupos asignados."
                    )


                else:

                    nombre_profesor = profesor.nombre

                    usuario = profesor.usuario


                    profesor.delete()


                    if usuario:

                        usuario.delete()


                    mensaje = (
                        f"El profesor {nombre_profesor} "
                        "fue eliminado correctamente."
                    )


            except Profesor.DoesNotExist:

                error = (
                    "El profesor no existe."
                )


    editar_id = request.GET.get(
        "editar"
    )


    if editar_id:

        try:

            profesor_editar = (
                Profesor.objects
                .select_related(
                    "usuario"
                )
                .get(
                    id=editar_id
                )
            )


        except Profesor.DoesNotExist:

            profesor_editar = None


    profesores = (
        Profesor.objects
        .select_related(
            "usuario"
        )
        .all()
    )


    contexto = {

        "profesores":
            profesores,

        "profesor_editar":
            profesor_editar,

        "error":
            error,

        "mensaje":
            mensaje,

    }


    return render(
        request,
        "admin_panel/profesores.html",
        contexto
    )


# =========================================================
# GRUPOS
# =========================================================

@admin_escuela_required
def admin_grupos(request):

    error = None
    mensaje = None
    grupo_editar = None


    if request.method == "POST":

        accion = request.POST.get(
            "accion"
        )


        if accion == "crear":

            nombre = request.POST.get(
                "nombre"
            )

            profesor_id = request.POST.get(
                "profesor"
            )


            if Grupo.objects.filter(
                nombre=nombre
            ).exists():

                error = (
                    "Ya existe un grupo con ese nombre."
                )


            else:

                profesor = None


                if profesor_id:

                    try:

                        profesor = Profesor.objects.get(
                            id=profesor_id
                        )


                    except Profesor.DoesNotExist:

                        error = (
                            "El profesor seleccionado "
                            "no existe."
                        )


                if error is None:

                    Grupo.objects.create(
                        nombre=nombre,
                        profesor=profesor
                    )


                    mensaje = (
                        "Grupo registrado correctamente."
                    )


        elif accion == "editar":

            grupo_id = request.POST.get(
                "grupo_id"
            )

            nombre = request.POST.get(
                "nombre"
            )

            profesor_id = request.POST.get(
                "profesor"
            )


            try:

                grupo = Grupo.objects.get(
                    id=grupo_id
                )


                if Grupo.objects.filter(
                    nombre=nombre
                ).exclude(
                    id=grupo.id
                ).exists():

                    error = (
                        "Ya existe otro grupo "
                        "con ese nombre."
                    )


                else:

                    profesor = None


                    if profesor_id:

                        try:

                            profesor = Profesor.objects.get(
                                id=profesor_id
                            )


                        except Profesor.DoesNotExist:

                            error = (
                                "El profesor seleccionado "
                                "no existe."
                            )


                    if error is None:

                        grupo.nombre = nombre

                        grupo.profesor = profesor

                        grupo.save()


                        mensaje = (
                            "Grupo actualizado correctamente."
                        )


            except Grupo.DoesNotExist:

                error = (
                    "El grupo no existe."
                )


        elif accion == "eliminar":

            grupo_id = request.POST.get(
                "grupo_id"
            )


            try:

                grupo = Grupo.objects.get(
                    id=grupo_id
                )


                if grupo.alumno_set.exists():

                    error = (
                        f"No se puede eliminar el grupo "
                        f"{grupo.nombre} porque tiene "
                        "alumnos asignados."
                    )


                else:

                    nombre_grupo = grupo.nombre


                    grupo.delete()


                    mensaje = (
                        f"El grupo {nombre_grupo} "
                        "fue eliminado correctamente."
                    )


            except Grupo.DoesNotExist:

                error = (
                    "El grupo no existe."
                )


    editar_id = request.GET.get(
        "editar"
    )


    if editar_id:

        try:

            grupo_editar = (
                Grupo.objects
                .select_related(
                    "profesor"
                )
                .get(
                    id=editar_id
                )
            )


        except Grupo.DoesNotExist:

            grupo_editar = None


    grupos = (
        Grupo.objects
        .select_related(
            "profesor"
        )
        .all()
    )


    profesores = Profesor.objects.all()


    contexto = {

        "grupos":
            grupos,

        "profesores":
            profesores,

        "grupo_editar":
            grupo_editar,

        "error":
            error,

        "mensaje":
            mensaje,

    }


    return render(
        request,
        "admin_panel/grupos.html",
        contexto
    )


# =========================================================
# ALUMNOS ADMIN
# =========================================================

@admin_escuela_required
def admin_alumnos(request):

    error = None
    mensaje = None
    alumno_editar = None


    if request.method == "POST":

        accion = request.POST.get(
            "accion"
        )


        if accion == "crear":

            nombre = request.POST.get(
                "nombre"
            )

            username = request.POST.get(
                "username"
            )

            password = request.POST.get(
                "password"
            )

            password2 = request.POST.get(
                "password2"
            )

            grupo_id = request.POST.get(
                "grupo"
            )

            nivel_id = request.POST.get(
                "nivel"
            )


            if password != password2:

                error = (
                    "Las contraseñas no coinciden."
                )


            elif User.objects.filter(
                username=username
            ).exists():

                error = (
                    "El nombre de usuario ya existe."
                )


            else:

                grupo = None

                nivel = None


                if grupo_id:

                    try:

                        grupo = Grupo.objects.get(
                            id=grupo_id
                        )


                    except Grupo.DoesNotExist:

                        error = (
                            "El grupo seleccionado "
                            "no existe."
                        )


                if (
                    nivel_id
                    and error is None
                ):

                    try:

                        nivel = Nivel.objects.get(
                            id=nivel_id
                        )


                    except Nivel.DoesNotExist:

                        error = (
                            "El nivel seleccionado "
                            "no existe."
                        )


                if error is None:

                    usuario = User.objects.create_user(
                        username=username,
                        password=password
                    )


                    Alumno.objects.create(
                        nombre=nombre,
                        usuario=usuario,
                        grupo=grupo,
                        nivel=nivel
                    )


                    mensaje = (
                        "Alumno registrado correctamente."
                    )


        elif accion == "editar":

            alumno_id = request.POST.get(
                "alumno_id"
            )

            nombre = request.POST.get(
                "nombre"
            )

            username = request.POST.get(
                "username"
            )

            password = request.POST.get(
                "password"
            )

            password2 = request.POST.get(
                "password2"
            )

            grupo_id = request.POST.get(
                "grupo"
            )

            nivel_id = request.POST.get(
                "nivel"
            )


            try:

                alumno = Alumno.objects.get(
                    id=alumno_id
                )

                usuario = alumno.usuario


                if (
                    password
                    and password != password2
                ):

                    error = (
                        "Las contraseñas no coinciden."
                    )


                elif (
                    usuario
                    and User.objects.filter(
                        username=username
                    ).exclude(
                        id=usuario.id
                    ).exists()
                ):

                    error = (
                        "El nombre de usuario ya existe."
                    )


                elif (
                    usuario is None
                    and User.objects.filter(
                        username=username
                    ).exists()
                ):

                    error = (
                        "El nombre de usuario ya existe."
                    )


                elif (
                    usuario is None
                    and not password
                ):

                    error = (
                        "Debes indicar una contraseña "
                        "para crear el acceso del alumno."
                    )


                else:

                    grupo = None

                    nivel = None


                    if grupo_id:

                        try:

                            grupo = Grupo.objects.get(
                                id=grupo_id
                            )


                        except Grupo.DoesNotExist:

                            error = (
                                "El grupo seleccionado "
                                "no existe."
                            )


                    if (
                        nivel_id
                        and error is None
                    ):

                        try:

                            nivel = Nivel.objects.get(
                                id=nivel_id
                            )


                        except Nivel.DoesNotExist:

                            error = (
                                "El nivel seleccionado "
                                "no existe."
                            )


                    if error is None:

                        alumno.nombre = nombre

                        alumno.grupo = grupo

                        alumno.nivel = nivel


                        if usuario:

                            usuario.username = username


                            if password:

                                usuario.set_password(
                                    password
                                )


                            usuario.save()


                        else:

                            usuario = User.objects.create_user(
                                username=username,
                                password=password
                            )

                            alumno.usuario = usuario


                        alumno.save()


                        mensaje = (
                            "Alumno actualizado correctamente."
                        )


            except Alumno.DoesNotExist:

                error = (
                    "El alumno no existe."
                )


        elif accion == "eliminar":

            alumno_id = request.POST.get(
                "alumno_id"
            )


            try:

                alumno = Alumno.objects.get(
                    id=alumno_id
                )

                nombre_alumno = alumno.nombre

                usuario = alumno.usuario


                alumno.delete()


                if usuario:

                    usuario.delete()


                mensaje = (
                    f"El alumno {nombre_alumno} "
                    "fue eliminado correctamente."
                )


            except Alumno.DoesNotExist:

                error = (
                    "El alumno no existe."
                )


    editar_id = request.GET.get(
        "editar"
    )


    if editar_id:

        try:

            alumno_editar = (
                Alumno.objects
                .select_related(
                    "usuario",
                    "grupo",
                    "nivel"
                )
                .get(
                    id=editar_id
                )
            )


        except Alumno.DoesNotExist:

            alumno_editar = None


    alumnos = (
        Alumno.objects
        .select_related(
            "usuario",
            "grupo",
            "nivel"
        )
        .all()
    )


    grupos = Grupo.objects.all()

    niveles = Nivel.objects.all()


    contexto = {

        "alumnos":
            alumnos,

        "grupos":
            grupos,

        "niveles":
            niveles,

        "alumno_editar":
            alumno_editar,

        "error":
            error,

        "mensaje":
            mensaje,

    }


    return render(
        request,
        "admin_panel/alumnos.html",
        contexto
    )

@alumno_required
@require_POST
def alumno_avatar(request):
    avatar_id = request.POST.get("avatar", "")
    if avatar_id not in {avatar["id"] for avatar in AVATARES_INICIALES}:
        return JsonResponse({"error": "Elige uno de los avatares disponibles."}, status=400)
    color = request.POST.get("color_header", request.alumno.color_header)
    if color not in {color["id"] for color in COLORES_HEADER}:
        return JsonResponse({"error": "Elige uno de los colores disponibles."}, status=400)
    # Solo modifica al alumno autenticado, nunca un ID enviado por el cliente.
    request.alumno.avatar = avatar_id
    request.alumno.color_header = color
    request.alumno.save(update_fields=["avatar", "color_header"])
    return redirect("acamari")


@alumno_required
@require_POST
def guardar_musirama(request, recurso_id):
    recurso = get_object_or_404(Recurso.objects.select_related("modulo__nivel"), id=recurso_id)
    if (request.alumno.nivel_id != recurso.modulo.nivel_id
            or request.alumno.nivel_id is None
            or recurso.tipo not in ("juego", "practica")
            or recurso.orden != 3 or recurso.modulo.orden != 1
            or not recurso_desbloqueado(request.alumno, recurso)):
        return JsonResponse({"ok": False}, status=403)
    try:
        ronda = int(request.POST.get("ronda", ""))
    except (TypeError, ValueError):
        return JsonResponse({"ok": False}, status=400)
    if not 0 <= ronda <= 9:
        return JsonResponse({"ok": False}, status=400)
    reiniciar = request.POST.get("reiniciar") == "1"
    with transaction.atomic():
        partida, _ = PartidaMusirama.objects.get_or_create(alumno=request.alumno, recurso=recurso)
        partida = PartidaMusirama.objects.select_for_update().get(pk=partida.pk)
        partida.ronda_pendiente = ronda if reiniciar else max(partida.ronda_pendiente, ronda)
        partida.save(update_fields=["ronda_pendiente", "fecha_actualizacion"])
    return JsonResponse({"ok": True, "ronda": partida.ronda_pendiente})
