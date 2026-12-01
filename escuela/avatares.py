# Identificadores estables; las rutas nunca se reciben del navegador.
AVATARES_INICIALES = (
    {"id": "avatar-01", "nombre": "Tonito sonriente", "imagen": "img/avatares/avatar-01.png"},
    {"id": "avatar-02", "nombre": "Tonito sorprendido", "imagen": "img/avatares/avatar-02.png"},
    {"id": "avatar-03", "nombre": "Tonito alegre", "imagen": "img/avatares/avatar-03.png"},
)
AVATAR_CHOICES = tuple((avatar["id"], avatar["nombre"]) for avatar in AVATARES_INICIALES)
