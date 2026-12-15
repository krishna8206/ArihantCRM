import { useContext } from 'react';
import { ConfigContext } from '../context/ConfigContext';

export function useConfig() {
  return useContext(ConfigContext);
}
