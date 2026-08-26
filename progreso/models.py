from django.db import models
from escuela.models import Alumno
from contenido.models import Recurso


class Progreso(models.Model):
    ESTADOS = [
        ("pendiente", "Pendiente"),
        ("en_progreso", "En progreso"),
        ("completado", "Completado"),
    ]

    alumno = models.ForeignKey(
        Alumno,
        on_delete=models.CASCADE,
        related_name="progresos"
    )

    recurso = models.ForeignKey(
        Recurso,
        on_delete=models.CASCADE,
        related_name="progresos"
    )

    estado = models.CharField(
        max_length=20,
        choices=ESTADOS,
        default="pendiente"
    )

    resultado = models.FloatField(
    null=True,
    blank=True
    )

    fecha_actualizacion = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.alumno} - {self.recurso}"