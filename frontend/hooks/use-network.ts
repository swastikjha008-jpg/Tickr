import { getNetworkConfig, type NetworkConfig } from "@/lib/config/networks";

/** Exposes the (static) demo / devnet configuration. */
export function useNetwork(): NetworkConfig {
  return getNetworkConfig();
}
