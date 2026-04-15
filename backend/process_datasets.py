from IA_Aplicada_Gestion_Ayudantes.backend.skills.google_spreadsheet import GoogleSpreadsheetSkill
from IA_Aplicada_Gestion_Ayudantes.backend.skills.google_auth import GoogleAuth
import IA_Aplicada_Gestion_Ayudantes.backend.config as config

class Process:
    def __init__(self):
        self.google_auth_instance = GoogleAuth(config.global_vars["service_account"],
                                               config.global_vars["url_scope"])
        self.google_credentials = self.google_auth_instance.get_credentials()

    def read_info(self):
        google_spreadsheet_ramos_alumno = GoogleSpreadsheetSkill(self.google_credentials, 
                                                                 config.global_vars["spreadsheet_url_ramos_alumno"])
        google_spreadsheet_pga_alumno = GoogleSpreadsheetSkill(self.google_credentials, 
                                                               config.global_vars["spreadsheet_url_pga_alumno"])
        google_spreadsheet_horario_ramo = GoogleSpreadsheetSkill(self.google_credentials, 
                                                                 config.global_vars["spreadsheet_url_horario_ramo"])
        google_spreadsheet_postulaciones_ayud = GoogleSpreadsheetSkill(self.google_credentials, 
                                                                       config.global_vars["spreadsheet_url_postulaciones_ayud"])
        google_spreadsheet_avance_malla_alumno = GoogleSpreadsheetSkill(self.google_credentials,
                                                                        config.global_vars["spreadsheet_url_avance_malla_alumno"])

        dataframe_ramos_alumno = google_spreadsheet_ramos_alumno.get_dataframe("UG307 - Ramos Inscritos por Per")
        dataframe_pga_alumno = google_spreadsheet_pga_alumno.get_dataframe("UG305 - Reporte Alumnos con Pro")
        dataframe_horario_ramo = google_spreadsheet_horario_ramo.get_dataframe("UG201 - Listado de NRC por Peri")
        dataframe_postulaciones_ayud = google_spreadsheet_postulaciones_ayud.get_dataframe("Registros")
        dataframe_avance_malla_alumno = google_spreadsheet_avance_malla_alumno.get_dataframe("RA311 - Cumplimiento de Malla P")

