export const routes = {
  serverList: "servers/list",
  serverChannels: (serverId: string) => `servers/${serverId}/channels`,
  archive: "archive",
} as const;
