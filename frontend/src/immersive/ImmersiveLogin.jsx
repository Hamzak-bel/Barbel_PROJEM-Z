import { useCallback, useEffect, useState } from 'react';
import LoginPage from '../pages/LoginPage.jsx';
import ServiceCenter, { supportsWorkshop, useMedia } from './ServiceCenter.jsx';
import '../styles/immersive-login.css';

/* Sign-in comes first; the 3D workshop is an optional tour that Barbel Robot offers on the login card. */
export default function ImmersiveLogin(props) {
  const mobile = useMedia('(max-width: 760px), (pointer: coarse)');
  const [webgl] = useState(supportsWorkshop);
  const [exploring,setExploring] = useState(false);
  const login = useCallback(() => setExploring(false), []);
  useEffect(() => {
    if (mobile) login();
  }, [mobile,login]);

  const available = webgl && !mobile;
  const note = available ? 'Atölye isteğe bağlıdır; giriş yapmadan da gezebilirsiniz.'
    : mobile ? '3D atölye masaüstü tarayıcıda açılır.' : '3D atölye için WebGL 2 desteği gerekiyor.';

  if (!exploring || !available || props.error) {
    return <div className="workshop-login"><LoginPage {...props} onExplore={available ? () => setExploring(true) : null} exploreNote={note} /></div>;
  }
  return <ServiceCenter login={login} exit={login} theme={props.theme} toggle={props.onToggleTheme} />;
}
