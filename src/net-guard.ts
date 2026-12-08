/**
 * 网络地址守卫：判定私网 / 回环 / 链路本地 / 唯一本地地址。
 *
 * 字符串黑名单挡不住 `localhost.`、`[::ffff:127.0.0.1]` 与 DNS rebinding，
 * 所以必须按「DNS 解析后的每一个地址」判定。CLI 的 `from-url` 与 DSH 的远程
 * 图片抓取共用这一份实现，避免两处漂移。
 */
import { lookup } from "node:dns/promises";

/** IPv4 点分十进制是否属于私网 / 回环 / 链路本地 / 组播等不应外连的范围。 */
function isPrivateV4(v4: string): boolean {
  const [a, b] = v4.split(".").map(Number);
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true; // 组播与保留段
  return false;
}

/** 单个 IP 是否属于私网 / 回环 / 链路本地 / 组播等不应外连的范围。 */
export function isPrivateAddress(ip: string): boolean {
  const addr = ip.toLowerCase().replace(/^\[|\]$/g, "");
  if (addr.startsWith("::ffff:")) {
    // IPv4-mapped IPv6：URL 会把 `::ffff:127.0.0.1` 归一化成 `::ffff:7f00:1`，
    // 点分与十六进制两种写法都要按 IPv4 判定，否则内网地址能绕过守卫。
    const tail = addr.slice(7);
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(tail)) return isPrivateV4(tail);
    const parts = tail.split(":");
    const last = parts[parts.length - 1] ?? "";
    const prev = parts.length >= 2 ? parts[parts.length - 2] ?? "0" : "0";
    const hi = Number.parseInt(prev, 16);
    const lo = Number.parseInt(last, 16);
    if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
      return isPrivateV4(`${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`);
    }
    return false;
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(addr)) return isPrivateV4(addr);
  if (addr === "::1" || addr === "::" || addr === "0:0:0:0:0:0:0:1") return true;
  if (/^f[cd]/.test(addr)) return true; // fc00::/7 唯一本地
  if (/^fe[89ab]/.test(addr)) return true; // fe80::/10 链路本地
  return false;
}

/**
 * 主机名是否指向私网。
 *
 * DNS 解析失败时返回 false——请求本身也会失败，不需要在这里重复报错。
 */
export async function isPrivateHost(hostname: string): Promise<boolean> {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "" || host === "localhost" || host.endsWith(".localhost") || host === "0.0.0.0") return true;
  if (isPrivateAddress(host)) return true;
  try {
    const resolved = await lookup(host, { all: true, verbatim: true });
    return resolved.some((entry) => isPrivateAddress(entry.address));
  } catch {
    return false;
  }
}
