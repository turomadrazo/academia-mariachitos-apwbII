from .models import Progreso
from contenido.models import Recurso


class ProgresoDAO:

    @staticmethod
    def obtener_por_alumno(alumno_id):
        return Progreso.objects.filter(alumno_id=alumno_id)

    @staticmethod
    def completar_recurso(alumno_id, recurso_id):
        progreso, creado = Progreso.objects.get_or_create(
            alumno_id=alumno_id,
            recurso_id=recurso_id
        )

        progreso.estado = "completado"
        progreso.save()

        return progreso

    @staticmethod
    def registrar_evaluacion(alumno_id, recurso_id, resultado):
        progreso, creado = Progreso.objects.get_or_create(
        alumno_id=alumno_id,
        recurso_id=recurso_id
    )

        progreso.estado = "completado"
        progreso.resultado = resultado
        progreso.save()

        return progreso


    @staticmethod
    def calcular_progreso_modulo(alumno_id, modulo_id):

        total_recursos = Recurso.objects.filter(
            modulo_id=modulo_id
        ).count()

        if total_recursos == 0:
            return 0

        completados = Progreso.objects.filter(
            alumno_id=alumno_id,
            recurso__modulo_id=modulo_id,
            estado="completado"
        ).count()

        return (completados / total_recursos) * 100