COLORES_HEADER = (
    {"id": "rojo", "nombre": "Rojo", "grupo": "Colores primarios"},
    {"id": "amarillo", "nombre": "Amarillo", "grupo": "Colores primarios"},
    {"id": "azul", "nombre": "Azul", "grupo": "Colores primarios"},
    {"id": "naranja", "nombre": "Naranja", "grupo": "Colores secundarios"},
    {"id": "verde", "nombre": "Verde", "grupo": "Colores secundarios"},
    {"id": "lila", "nombre": "Violeta", "grupo": "Colores secundarios"},
)
HEADER_CHOICES = tuple((color["id"], color["nombre"]) for color in COLORES_HEADER)
