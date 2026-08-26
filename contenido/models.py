from django.db import models

from django.db import models
from escuela.models import Nivel


class Modulo(models.Model):
    nombre = models.CharField(max_length=100)

    nivel = models.ForeignKey(
        Nivel,
        on_delete=models.CASCADE,
        related_name="modulos"
    )

    orden = models.PositiveIntegerField()

    def __str__(self):
        return self.nombre

class Recurso(models.Model):
    TIPOS = [
    ("aprendizaje", "Aprendizaje"),
    ("practica", "Práctica"),
    ("evaluacion", "Evaluación"),
    ]   

    modulo = models.ForeignKey(
        Modulo,
        on_delete=models.CASCADE,
        related_name="recursos"
    )

    tipo = models.CharField(
        max_length=20,
        choices=TIPOS
    )

    titulo = models.CharField(max_length=150)
    url = models.URLField()
    orden = models.PositiveIntegerField()

    def __str__(self):
        return self.titulo  
