# Identificadores estables; las rutas nunca se reciben del navegador.
AVATARES_INICIALES = (
    {"id": "avatar-01", "nombre": "Tonito", "imagen": "img/avatares/avatar-01.webp"},
    {"id": "avatar-02", "nombre": "Ger", "imagen": "img/avatares/avatar-02.webp"},
    {"id": "avatar-03", "nombre": "Bombo", "imagen": "img/avatares/avatar-03.webp"},
)
AVATAR_CHOICES = tuple((avatar["id"], avatar["nombre"]) for avatar in AVATARES_INICIALES)
