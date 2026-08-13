"""ConfigurationService — single source of truth for financial limits."""
from repositories.configuration_repository import ConfigurationRepository


class ConfigurationService:
    def __init__(self, configuration_repository: ConfigurationRepository = None):
        self.configuration_repository = configuration_repository or ConfigurationRepository()

    def get_limits(self, currency):
        return self.configuration_repository.get_or_default(currency)

    def set_limits(self, currency, **limits):
        return self.configuration_repository.upsert(currency, **limits)
