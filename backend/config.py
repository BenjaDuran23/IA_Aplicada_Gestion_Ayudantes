import os
from dotenv import dotenv_values

def parse_value(value):
    if value is None:
        return None

    value = value.strip()
    if value.lower() in ["true", "false"]:
        return value.lower() == "true"

    if value.isdigit():
        return int(value)
    try:
        return float(value)
    except ValueError:
        # String case
        return value

ENVIRONMENT = "PRO"
global_vars = {}

if ENVIRONMENT == "PROD":
    # Ruta del contenedor de docker

    # Inicialización de variables de entorno en contenedor de docker
    global_vars = {variable_name: parse_value(value) for variable_name, value in os.environ.items()}
else:
    # Ruta del proyecto local
    
    # Inicialización de variables en entorno local
    global_vars = {variable_name: parse_value(value) for variable_name, value in dotenv_values(".env").items()}