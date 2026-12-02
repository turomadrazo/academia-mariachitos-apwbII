from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("escuela", "0009_alumno_color_header")]
    operations = [migrations.AlterField(
        model_name="alumno", name="color_header",
        field=models.CharField(max_length=16, default="amarillo", choices=[
            ("rojo", "Rojo"), ("amarillo", "Amarillo"), ("azul", "Azul"),
            ("naranja", "Naranja"), ("verde", "Verde"), ("lila", "Violeta"),
        ]),
    )]
