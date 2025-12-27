import Pocketbase from 'pocketbase';
import { PB_URL } from './constants';

export function pbServer() {
  const pb = new Pocketbase(PB_URL);
  pb.autoCancellation(false);
  return pb;
}

export function pbClient() {
  const pb = new Pocketbase(PB_URL);
  pb.autoCancellation(true);
  return pb;
}
