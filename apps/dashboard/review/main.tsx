import { createRoot } from 'react-dom/client';
import EquipmentHealthView from '../src/views/EquipmentHealthView';
import './style.css';

createRoot(document.getElementById('root')!).render(<EquipmentHealthView standalone />);
