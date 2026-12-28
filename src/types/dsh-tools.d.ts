/**
 * Ambient shape of the host-provided tool helper module. `@deepseek-ai/dsh-tools`
 * ships with the DSH runtime and is never installed into this package at build
 * time, so the plugin only dynamically imports it and falls back to a local
 * schema compiler when the module is not resolvable (e.g. profile installs).
 */

declare module "@deepseek-ai/dsh-tools" {
  export interface DshDefineToolOptions {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
    output: {
      schema: Record<string, unknown>;
      render(args: unknown, value: unknown): Array<{ type: "text"; text: string }>;
    };
    execute(args: any, exec: { signal?: AbortSignal }): Promise<unknown>;
  }

  export function defineTool(options: DshDefineToolOptions): unknown;
}
