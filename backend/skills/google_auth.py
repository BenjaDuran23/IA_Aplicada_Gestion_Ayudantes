from google.oauth2.service_account import Credentials as ServiceAccountCredentials

class GoogleAuth:
    def __init__(self, service_account_dict, url_scope, logger):
        self.service_account_dict = service_account_dict
        self.url_scope = url_scope
        self.credentials = self.build_service_account_credentials(self.service_account_dict, 
                                                                  self.url_scope)
        self.logger = logger

    def get_credentials(self):
        return self.credentials

    def build_service_account_credentials(self, service_account_dict, url_scope):
        """
        Crea credenciales usando una Service Account.

        Parameters
        ----------
        service_account_dict:
            Diccionario con las credenciales de la cuenta de servicio.
        
        returns: 
            Credenciales de la cuenta de servicio

        """
        try: 
            credentials = ServiceAccountCredentials.from_json_keyfile_dict(service_account_dict,
                                                                       scopes=[url_scope])
            return credentials
        except Exception as e:
            self.logger.info(f"Error trying to initialize credentials: {e}")