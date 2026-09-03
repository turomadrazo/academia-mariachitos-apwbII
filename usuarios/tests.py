from django.test import TestCase
from django.contrib.auth.models import User
from django.urls import reverse

from escuela.models import Alumno, Nivel
from contenido.models import Modulo, Recurso
from progreso.models import Progreso


class IntegracionFrontendBackendTests(TestCase):

    def setUp(self):

        self.nivel = Nivel.objects.create(
            nombre="Nivel 1"
        )

        self.usuario = User.objects.create_user(
            username="alumno_test",
            password="12345678"
        )

        self.alumno = Alumno.objects.create(
            nombre="Alumno Test",
            usuario=self.usuario,
            nivel=self.nivel
        )

        self.modulo = Modulo.objects.create(
            nombre="El sonido y el silencio",
            nivel=self.nivel,
            orden=1
        )

        self.recurso = Recurso.objects.create(
            modulo=self.modulo,
            tipo="video",
            titulo="Todo suena",
            url="https://ejemplo.com/video.mp4",
            orden=1
        )


    # =====================================================
    # 1. ACAMARI REQUIERE AUTENTICACIÓN
    # =====================================================

    def test_acamari_requiere_autenticacion(self):

        respuesta = self.client.get(
            reverse("acamari")
        )

        self.assertEqual(
            respuesta.status_code,
            302
        )

        self.assertIn(
            reverse("alumno_login"),
            respuesta.url
        )


    # =====================================================
    # 2. LOGIN DEL ALUMNO
    # =====================================================

    def test_login_alumno_permite_entrar_a_acamari(self):

        login_correcto = self.client.login(
            username="alumno_test",
            password="12345678"
        )

        self.assertTrue(
            login_correcto
        )

        respuesta = self.client.get(
            reverse("acamari")
        )

        self.assertEqual(
            respuesta.status_code,
            200
        )

        self.assertContains(
            respuesta,
            "¡Hola, Alumno!"
        )


    # =====================================================
    # 3. RECURSO DEL NIVEL DEL ALUMNO
    # =====================================================

    def test_alumno_puede_abrir_recurso_de_su_nivel(self):

        self.client.login(
            username="alumno_test",
            password="12345678"
        )

        respuesta = self.client.get(
            reverse(
                "alumno_recurso",
                args=[self.recurso.id]
            )
        )

        self.assertEqual(
            respuesta.status_code,
            200
        )

        self.assertContains(
            respuesta,
            "Todo suena"
        )


    # =====================================================
    # 4. COMPLETAR RECURSO GUARDA PROGRESO
    # =====================================================

    def test_completar_recurso_guarda_progreso(self):

        self.client.login(
            username="alumno_test",
            password="12345678"
        )

        respuesta = self.client.post(
            reverse(
                "completar_recurso",
                args=[self.recurso.id]
            )
        )

        self.assertEqual(
            respuesta.status_code,
            200
        )

        progreso = Progreso.objects.get(
            alumno=self.alumno,
            recurso=self.recurso
        )

        self.assertEqual(
            progreso.estado,
            "completado"
        )


    # =====================================================
    # 5. ALUMNO NO PUEDE ABRIR RECURSO DE OTRO NIVEL
    # =====================================================

    def test_alumno_no_puede_abrir_recurso_de_otro_nivel(self):

        otro_nivel = Nivel.objects.create(
            nombre="Nivel 2"
        )

        otro_modulo = Modulo.objects.create(
            nombre="Módulo Nivel 2",
            nivel=otro_nivel,
            orden=1
        )

        otro_recurso = Recurso.objects.create(
            modulo=otro_modulo,
            tipo="video",
            titulo="Video Nivel 2",
            url="https://ejemplo.com/video2.mp4",
            orden=1
        )

        self.client.login(
            username="alumno_test",
            password="12345678"
        )

        respuesta = self.client.get(
            reverse(
                "alumno_recurso",
                args=[otro_recurso.id]
            )
        )

        self.assertEqual(
            respuesta.status_code,
            302
        )

        self.assertEqual(
            respuesta.url,
            reverse("acamari")
        )