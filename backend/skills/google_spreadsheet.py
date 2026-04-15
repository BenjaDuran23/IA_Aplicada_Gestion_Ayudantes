import gspread
import pandas as pd
from google.auth.credentials import Credentials

from .google_auth import (
	DEFAULT_SCOPES,
	build_service_account_credentials,
	build_user_oauth_credentials,
)
class GoogleSpreadsheetSkill:
	def __init__(self, credentials, worksheet_url):
		self._client = gspread.authorize(credentials)
		self.worksheet_url = worksheet_url

	def from_service_account(cls,
		service_account_file: str,
		scopes: Iterable[str] | None = None,
		subject: str | None = None,
	) -> "GoogleSpreadsheetSkill":
		creds = build_service_account_credentials(
			service_account_file=service_account_file,
			scopes=scopes or DEFAULT_SCOPES,
			subject=subject,
		)
		return cls(credentials=creds)

	@classmethod
	def from_user_oauth(
		cls,
		client_secret_file: str,
		token_file: str = "token.json",
		scopes: Iterable[str] | None = None,
		force_reauth: bool = False,
		use_local_server: bool = True,
	) -> "GoogleSpreadsheetSkill":
		creds = build_user_oauth_credentials(
			client_secret_file=client_secret_file,
			token_file=token_file,
			scopes=scopes or DEFAULT_SCOPES,
			force_reauth=force_reauth,
			use_local_server=use_local_server,
		)
		return cls(credentials=creds)

	def open_spreadsheet(self, spreadsheet_id, spreadsheet_url,	title):
		if spreadsheet_id:
			return self._client.open_by_key(spreadsheet_id)
		if spreadsheet_url:
			return self._client.open_by_url(spreadsheet_url)
		if title:
			return self._client.open(title)
		raise ValueError("Debes indicar spreadsheet_id, spreadsheet_url o title para abrir el archivo.")

	def read_worksheet(self,spreadsheet_id, spreadsheet_url , title):
		spreadsheet = self.open_spreadsheet(
			spreadsheet_id=spreadsheet_id,
			spreadsheet_url=spreadsheet_url,
			title=title,
		)



		return self.worksheet_to_dataframe(
			worksheet=worksheet,
			evaluate_formulas=cfg.evaluate_formulas,
			drop_empty_rows=cfg.drop_empty_rows,
			dtype=dtype,
		)

	@staticmethod
	def worksheet_to_dataframe(worksheet):
		rows = worksheet.get_all_values(
			value_render_option="FORMATTED_VALUE",
			maintain_size=False,
			pad_values=True,
		)

		if not rows:
			return pd.DataFrame()

		headers = _normalize_headers(rows[0])
		data_rows = rows[1:]

		df = pd.DataFrame(data_rows, columns=headers)

		raw_rows = worksheet.get_all_values(
			value_render_option="FORMULA",
			maintain_size=False,
			pad_values=True,
		)
		raw_df = pd.DataFrame(raw_rows[1:], columns=headers)
		return raw_df
