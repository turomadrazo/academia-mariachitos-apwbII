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

class MusiramaPersistenceTests(TestCase):
    def setUp(self):
        self.nivel = Nivel.objects.create(nombre='Nivel 1')
        self.user = User.objects.create_user(username='musirama')
        self.alumno = Alumno.objects.create(nombre='Uno', usuario=self.user, nivel=self.nivel)
        self.otro = Alumno.objects.create(nombre='Dos', nivel=self.nivel)
        self.modulo = Modulo.objects.create(nombre='Sonidos', nivel=self.nivel, orden=1)
        self.recurso = Recurso.objects.create(modulo=self.modulo, tipo='practica', titulo='Todo suena', orden=3)
        self.client.force_login(self.user)
        self.url = reverse('guardar_musirama', args=[self.recurso.id])

    def test_round_survives_reload_and_belongs_to_current_student(self):
        from progreso.models import PartidaMusirama
        self.assertEqual(self.client.post(self.url, {'ronda': 4, 'alumno': self.otro.pk}).status_code, 200)
        partida = PartidaMusirama.objects.get(alumno=self.alumno, recurso=self.recurso)
        self.assertEqual(partida.ronda_pendiente, 4)
        self.assertFalse(PartidaMusirama.objects.filter(alumno=self.otro).exists())
        response = self.client.get(reverse('alumno_recurso', args=[self.recurso.id]))
        self.assertContains(response, 'data-ronda="4"')
        self.assertFalse(Progreso.objects.filter(alumno=self.alumno, recurso=self.recurso, estado='completado').exists())

    def test_delayed_save_cannot_move_progress_back_and_explicit_reset_can(self):
        self.client.post(self.url, {'ronda': 6})
        self.assertEqual(self.client.post(self.url, {'ronda': 2}).json()['ronda'], 6)
        self.assertEqual(self.client.post(self.url, {'ronda': 0, 'reiniciar': '1'}).json()['ronda'], 0)

    def test_validation_level_and_method(self):
        for value in ('x', -1, 10):
            self.assertEqual(self.client.post(self.url, {'ronda': value}).status_code, 400)
        self.assertEqual(self.client.get(self.url).status_code, 405)
        self.alumno.nivel = Nivel.objects.create(nombre='Otro nivel')
        self.alumno.save()
        self.assertEqual(self.client.post(self.url, {'ronda': 1}).status_code, 403)

    def test_csrf_is_required(self):
        from django.test import Client
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(client.post(self.url, {'ronda': 1}).status_code, 403)


class CanastasRoutingTests(TestCase):
    def test_fuerte_suave_opens_canastas_and_keeps_access_checks(self):
        from unittest.mock import patch
        nivel = Nivel.objects.create(nombre='Nivel 1')
        user = User.objects.create_user(username='canastas')
        alumno = Alumno.objects.create(nombre='Prueba', usuario=user, nivel=nivel)
        modulo = Modulo.objects.create(nombre='Sonidos', orden=1, nivel=nivel)
        recurso = Recurso.objects.create(modulo=modulo, tipo='practica', titulo='Fuerte o suave', orden=4)
        self.client.force_login(user)
        with patch('usuarios.views.recurso_desbloqueado', return_value=True):
            response = self.client.get(reverse('alumno_recurso', args=[recurso.pk]))
        self.assertTemplateUsed(response, 'alumno/juego_canastas.html')
        self.assertContains(response, 'canastas.js')
        with patch('usuarios.views.recurso_desbloqueado', return_value=False):
            response = self.client.get(reverse('alumno_recurso', args=[recurso.pk]))
        self.assertRedirects(response, reverse('acamari'), fetch_redirect_response=False)

class LibroEvaluacionRoutingTests(TestCase):
    def test_modulo_uno_opens_book_and_keeps_access_checks(self):
        from unittest.mock import patch
        nivel = Nivel.objects.create(nombre='Nivel 1')
        user = User.objects.create_user(username='libro-evaluacion')
        alumno = Alumno.objects.create(nombre='Prueba', usuario=user, nivel=nivel)
        modulo = Modulo.objects.create(nombre='Sonidos', orden=1, nivel=nivel)
        recurso = Recurso.objects.create(modulo=modulo, tipo='evaluacion', titulo='Evaluación', orden=5)
        self.client.force_login(user)
        with patch('usuarios.views.recurso_desbloqueado', return_value=True):
            response = self.client.get(reverse('alumno_recurso', args=[recurso.pk]))
        self.assertTemplateUsed(response, 'alumno/evaluacion_libro.html')
        self.assertContains(response, 'evaluacion-libro.js')
        with patch('usuarios.views.recurso_desbloqueado', return_value=False):
            response = self.client.get(reverse('alumno_recurso', args=[recurso.pk]))
        self.assertRedirects(response, reverse('acamari'), fetch_redirect_response=False)
