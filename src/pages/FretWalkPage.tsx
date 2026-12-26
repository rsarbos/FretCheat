import ChordwalkApp from '../fretwalk/App';
import { AppTopBar } from '../components/shared/AppTopBar';
import '../fretwalk/FretWalkPage.css';

export function FretWalkPage() {
  return (
    <>
      <AppTopBar />
      <div className="fretwalk-root">
        <ChordwalkApp />
      </div>
    </>
  );
}
