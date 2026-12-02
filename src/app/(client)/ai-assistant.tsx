import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AssistantChat } from '@/features/ai-assistant/components/assistant-chat';
import type { AssistantVehicleOption } from '@/features/ai-assistant/constants';
import { listMyVehicles } from '@/features/client/service';
import {
  getPrimaryVehicleId,
  sortVehiclesWithPrimary,
} from '@/features/vehicles/primary-storage';
import { useSessionUser } from '@/hooks/use-session-user';

/**
 * Chat AI sisi client (stack screen dibuka lewat shortcut "Tanya AI" di Beranda).
 * Kendaraan dari Garasi (diurutkan dengan kendaraan utama) dipakai sebagai konteks.
 */
export default function ClientAIAssistantScreen() {
  const { user } = useSessionUser();
  const userId = user?.id;
  const [vehicles, setVehicles] = useState<AssistantVehicleOption[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      Promise.all([
        listMyVehicles(),
        userId ? getPrimaryVehicleId(userId) : Promise.resolve(null),
      ])
        .then(([rows, primaryId]) => {
          if (!active) return;
          const sorted = sortVehiclesWithPrimary(rows, primaryId);
          setVehicles(
            sorted.map((vehicle) => ({
              id: vehicle.id,
              label: [vehicle.brand, vehicle.model, vehicle.year]
                .filter(Boolean)
                .join(' '),
              type: vehicle.type,
            })),
          );
        })
        .catch(() => {
          // Tanpa data garasi chat tetap jalan dengan konteks "Umum".
        });

      return () => {
        active = false;
      };
    }, [userId]),
  );

  return <AssistantChat persona="client" vehicles={vehicles} showBack />;
}
