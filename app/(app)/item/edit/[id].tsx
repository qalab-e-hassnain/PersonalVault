// Screen 7 (edit) — Edit existing vault item
import { useLocalSearchParams } from 'expo-router';
import AddEditItemForm from '@/src/components/AddEditItemForm';

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AddEditItemForm existingId={id} />;
}
