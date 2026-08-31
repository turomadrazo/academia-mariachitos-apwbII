from .models import Alumno, Profesor, Grupo, Nivel


class AlumnoDAO:

    @staticmethod
    def obtener_por_id(alumno_id):
        return Alumno.objects.get(id=alumno_id)

    @staticmethod
    def listar():
        return Alumno.objects.all()

    @staticmethod
    def crear(nombre, grupo=None, nivel=None, usuario=None):
        return Alumno.objects.create(
            nombre=nombre,
            grupo=grupo,
            nivel=nivel,
            usuario=usuario
        )
    @staticmethod
    def actualizar(alumno_id, nombre):
        alumno = Alumno.objects.get(id=alumno_id)
        alumno.nombre = nombre
        alumno.save()
        return alumno

    @staticmethod
    def eliminar(alumno_id):
        alumno = Alumno.objects.get(id=alumno_id)
        alumno.delete()


class ProfesorDAO:

    @staticmethod
    def obtener_por_id(profesor_id):
        return Profesor.objects.get(id=profesor_id)

    @staticmethod
    def listar():
        return Profesor.objects.all()

    @staticmethod
    def obtener_por_correo(correo):
        return Profesor.objects.get(correo=correo)


class GrupoDAO:

    @staticmethod
    def obtener_por_id(grupo_id):
        return Grupo.objects.get(id=grupo_id)

    @staticmethod
    def listar():
        return Grupo.objects.all()

    @staticmethod
    def obtener_por_profesor(profesor_id):
        return Grupo.objects.filter(profesor_id=profesor_id)


class NivelDAO:

    @staticmethod
    def obtener_por_id(nivel_id):
        return Nivel.objects.get(id=nivel_id)

    @staticmethod
    def listar():
        return Nivel.objects.all()

    

