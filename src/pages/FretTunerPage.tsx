import { useNavigate } from 'react-router-dom';
import { ChromaticTunerModal } from '../components/ChromaticTunerModal';
import { HubPage } from './HubPage';

export function FretTunerPage() {
  const navigate = useNavigate();
  return (
    <>
      <HubPage />
      <ChromaticTunerModal isOpen onClose={() => navigate('/')} />
    </>
  );
}
