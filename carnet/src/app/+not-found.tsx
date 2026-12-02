import { Redirect } from 'expo-router';

/** Toute adresse inconnue renvoie à l'accueil (utile aussi pour l'aperçu web). */
export default function NotFound() {
  return <Redirect href="/" />;
}
