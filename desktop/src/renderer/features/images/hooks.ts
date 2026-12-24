import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@/helpers/bridge.helper';
import { IMAGES_QUERY_KEY } from './constants';

export const useImages = () =>
  useQuery({
    queryKey: IMAGES_QUERY_KEY,
    queryFn: () => unwrap(window.backupManager.listTestImages()),
  });
