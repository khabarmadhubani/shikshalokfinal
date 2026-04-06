import { useGetSettings } from "@workspace/api-client-react";

export function useParsedSettings() {
  const { data: settings, isLoading, error } = useGetSettings({
    query: {
      queryKey: ["/api/settings"],
    }
  });

  let parsedConfig: any = {};
  try {
    if (settings?.websiteConfig) {
      parsedConfig = JSON.parse(settings.websiteConfig);
    }
  } catch (e) {
    console.error("Failed to parse websiteConfig", e);
  }

  return {
    settings,
    config: parsedConfig,
    isLoading,
    error
  };
}
