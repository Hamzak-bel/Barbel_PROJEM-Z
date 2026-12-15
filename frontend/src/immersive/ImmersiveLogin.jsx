import { useState } from 'react';
import LoginPage from '../pages/LoginPage.jsx';
import { supportsWorkshop, useMedia } from './ServiceCenter.jsx';
import '../styles/immersive-login.css';

/* Sign-in comes first; the 3D workshop is an optional tour that Barbel Robot offers on the login card.
   The workshop itself is rendered by App so that it stays mounted when the visitor signs in there. */
export default function ImmersiveLogin({ onExplore, ...props }) {
  const mobile = useMedia('(max-width: 760px), (pointer: coarse)');
  const [webgl] = useState(supportsWorkshop);
  const available = webgl && !mobile;
  const note = available ? 'Atölye isteğe bağlıdır; giriş yapmadan da gezebilirsiniz.'
    : mobile ? '3D atölye masaüstü tarayıcıda açılır.' : '3D atölye için WebGL 2 desteği gerekiyor.';
  return <div className="workshop-login"><LoginPage {...props} onExplore={available ? onExplore : null} exploreNote={note} /></div>;
}
