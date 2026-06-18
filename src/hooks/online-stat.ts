import { useState, useEffect } from "react";
import NetInfo from "@react-native-community/netinfo";

export function useNetwork() {
  const [isOnline, setIsOnline] = useState<boolean | null>(null);

  useEffect(() => {
    NetInfo.fetch().then((state) => {
      setIsOnline(!!state.isConnected && !!state.isInternetReachable);
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(!!state.isConnected && !!state.isInternetReachable);
    });

    return () => unsubscribe();
  }, []);

  return { isOnline };
}