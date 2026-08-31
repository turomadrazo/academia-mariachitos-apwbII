from .models import Modulo, Recurso


class ModuloDAO:

    @staticmethod
    def obtener_por_id(modulo_id):
        return Modulo.objects.get(id=modulo_id)

    @staticmethod
    def listar():
        return Modulo.objects.all().order_by("orden")

    @staticmethod
    def obtener_por_nivel(nivel_id):
        return Modulo.objects.filter(
            nivel_id=nivel_id
        ).order_by("orden")


class RecursoDAO:

    @staticmethod
    def obtener_por_id(recurso_id):
        return Recurso.objects.get(id=recurso_id)

    @staticmethod
    def listar():
        return Recurso.objects.all().order_by("orden")

    @staticmethod
    def obtener_por_modulo(modulo_id):
        return Recurso.objects.filter(
            modulo_id=modulo_id
        ).order_by("orden")

    @staticmethod
    def obtener_por_tipo(modulo_id, tipo):
        return Recurso.objects.filter(
            modulo_id=modulo_id,
            tipo=tipo
        ).order_by("orden")