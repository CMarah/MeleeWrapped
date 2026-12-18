import React, {
  useState,
  useEffect,
}                       from 'react';
import SlpSelector      from './SlpSelector';
import LoadingBar       from './LoadingBar';
import { Result }       from '../lib/types';
import { current_year } from '../lib/year';

interface SlpFilesProcessorProps {
  setFullResults: React.Dispatch<React.SetStateAction<Array<Result>>>;
}

declare module 'react' {
  interface HTMLAttributes<T> extends AriaAttributes, DOMAttributes<T> {
    // extends React's HTMLAttributes
    directory?: string;
    webkitdirectory?:string;
  }
}

const slippi_workers = [
  new Worker(new URL('../lib/worker.js', import.meta.url)),
  new Worker(new URL('../lib/worker.js', import.meta.url)),
  new Worker(new URL('../lib/worker.js', import.meta.url)),
  new Worker(new URL('../lib/worker.js', import.meta.url)),
  new Worker(new URL('../lib/worker.js', import.meta.url)),
  new Worker(new URL('../lib/worker.js', import.meta.url)),
  new Worker(new URL('../lib/worker.js', import.meta.url)),
  new Worker(new URL('../lib/worker.js', import.meta.url)),
];

const SlpFilesProcessor: React.FC<SlpFilesProcessorProps> = ({
  setFullResults,
}) => {
  const [slp_files, setSlpFiles] = useState<Array<File>>([]);
  const [results, setResults ]   = useState<Array<Result>>([]);
  const [no_valid_games, setNoValidGames] = useState(false);

  // Send files to worker
  useEffect(() => {
    if (slp_files.length) {
      slp_files.forEach((file, i) => slippi_workers[i%slippi_workers.length].postMessage({ file }));
    }
  }, [slp_files]);

  // Process results received from worker
  useEffect(() => {
    slippi_workers.forEach(slippi_worker => {
      slippi_worker.addEventListener('message', ({ data }) => {
        setResults(results => results.concat(data));
      });
    });
  }, [setResults]);

  // Mark as done
  useEffect(() => {
    if (slp_files.length && slp_files.length === results.length) {
      const valid_results = results.filter(r => r);
      if (valid_results.length === 0) setNoValidGames(true);
      setFullResults(valid_results);
    }
  }, [results, slp_files, setFullResults]);

  if (no_valid_games) {
    return (<div className="flex flex-grow flex-col items-center justify-center" style={{width: '25em', height: '100%'}}>
      <div style={{ margin: '2em 0', fontSize: '1.4em' }}>
        I found no valid games from {current_year} in those files.
      </div>
    </div>);
  }

  return (<div className="flex flex-grow relative" style={{width: '100%', height: '100%'}}>
    {slp_files.length === 0 ?
      (<SlpSelector setSlpFiles={setSlpFiles}/>) :
      (<LoadingBar num_files={slp_files.length} num_results={results.length}/>)
    }
  </div>);
};
export default SlpFilesProcessor;
