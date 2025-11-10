import React, { useState, useCallback, useEffect } from 'react';
import { extractDataFromImage } from './services/geminiService';
import { ElectionData, PartyResult } from './types';

const FileUploadIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l-3.75 3.75M12 9.75l3.75 3.75M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM21 21H3" />
  </svg>
);

const LoaderIcon: React.FC<{className?: string}> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
);

const ResultsTable: React.FC<{ data: ElectionData[], allParties: string[] }> = ({ data, allParties }) => {
    if (data.length === 0) {
        return <p className="text-center text-gray-500 mt-8">No data extracted yet. Upload images and process them to see results.</p>;
    }

    const headers = [
        "File Name", "S/N", "State (Code)", "LGA (Code)", "Reg. Area (Code)", "Polling Unit (Code)",
        "Voters on Register", "Accredited Voters", "Ballots Issued",
        ...allParties
    ];

    return (
        <div className="overflow-x-auto bg-white rounded-lg shadow">
            <table className="min-w-full text-sm divide-y divide-gray-200">
                <thead className="bg-gray-100">
                    <tr>
                        {headers.map(header => (
                            <th key={header} className="px-4 py-2 font-semibold text-left text-gray-600 whitespace-nowrap">{header}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {data.map((row, index) => {
                         const partyVotesMap = new Map<string, number | null>();
                         row.partyResults.forEach(pr => {
                             if(pr.party) partyVotesMap.set(pr.party, pr.votes);
                         });

                        return (
                            <tr key={index} className="hover:bg-gray-50">
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700">{row.fileName}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700">{row.serialNumber ?? 'N/A'}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700">{row.state ?? 'N/A'} {row.stateCode ? `(${row.stateCode})` : ''}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700">{row.localGovernmentArea ?? 'N/A'} {row.lgaCode ? `(${row.lgaCode})` : ''}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700">{row.registrationArea ?? 'N/A'} {row.regAreaCode ? `(${row.regAreaCode})` : ''}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700">{row.pollingUnit ?? 'N/A'} {row.pollingUnitCode ? `(${row.pollingUnitCode})` : ''}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700 text-center">{row.votersOnRegister ?? 'N/A'}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700 text-center">{row.accreditedVoters ?? 'N/A'}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-gray-700 text-center">{row.ballotPapersIssued ?? 'N/A'}</td>
                                {allParties.map(party => (
                                    <td key={party} className="px-4 py-2 whitespace-nowrap text-gray-700 text-center font-medium">{partyVotesMap.get(party) ?? 0}</td>
                                ))}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};


function App() {
  const [files, setFiles] = useState<File[]>([]);
  const [extractedData, setExtractedData] = useState<ElectionData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [csvUrl, setCsvUrl] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setFiles(Array.from(event.target.files));
    }
  };
  
  const getAllParties = useCallback((): string[] => {
    const partySet = new Set<string>();
    extractedData.forEach(data => {
        data.partyResults.forEach(pr => {
            if (pr.party) {
                partySet.add(pr.party);
            }
        });
    });
    return Array.from(partySet).sort();
  }, [extractedData]);

  useEffect(() => {
    if (extractedData.length === 0) {
        setCsvUrl(null);
        return;
    }

    const allParties = getAllParties();
    const headers = [
      "fileName", "serialNumber", "state", "localGovernmentArea",
      "registrationArea", "pollingUnit", "stateCode", "lgaCode", "regAreaCode", "pollingUnitCode",
      "votersOnRegister", "accreditedVoters", "ballotPapersIssued", "unusedBallotPapers",
      "spoiledBallotPapers", "rejectedBallots", "totalValidVotes", "totalUsedBallotPapers",
      "presidingOfficerName", ...allParties
    ];
    
    const codeHeaderIndices = new Set([
        headers.indexOf("serialNumber"),
        headers.indexOf("stateCode"),
        headers.indexOf("lgaCode"),
        headers.indexOf("regAreaCode"),
        headers.indexOf("pollingUnitCode"),
    ]);

    const csvRows = [headers.join(',')];
    extractedData.forEach(data => {
        const partyVotesMap = new Map<string, number | null>();
        data.partyResults.forEach(pr => {
             if(pr.party) partyVotesMap.set(pr.party, pr.votes);
        });

      const rowData = [
        data.fileName,
        data.serialNumber, data.state, data.localGovernmentArea, data.registrationArea, data.pollingUnit,
        data.stateCode, data.lgaCode, data.regAreaCode, data.pollingUnitCode,
        data.votersOnRegister, data.accreditedVoters, data.ballotPapersIssued, data.unusedBallotPapers,
        data.spoiledBallotPapers, data.rejectedBallots, data.totalValidVotes, data.totalUsedBallotPapers,
        data.presidingOfficerName,
        ...allParties.map(party => partyVotesMap.get(party) ?? 0)
      ];
      
      const csvRow = rowData.map((value, index) => {
          const strValue = String(value ?? '');
          
          // For code fields, format as `="VALUE"` to force text interpretation in spreadsheet software
          if (codeHeaderIndices.has(index) && strValue) {
              return `="${strValue.replace(/"/g, '""')}"`;
          }

          // Standard CSV escaping for values with commas or quotes
          if (strValue.includes(',') || strValue.includes('"')) {
              return `"${strValue.replace(/"/g, '""')}"`;
          }
          return strValue;
      });
      
      csvRows.push(csvRow.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    setCsvUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [extractedData, getAllParties]);

  const processImages = useCallback(async () => {
    if (files.length === 0) return;

    setIsLoading(true);
    setError(null);
    setExtractedData([]);
    setProgress({ current: 0, total: files.length });

    const results: ElectionData[] = [];
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgress({ current: i + 1, total: files.length });
        try {
            const data = await extractDataFromImage(file);
            if (data) {
                results.push(data);
                setExtractedData([...results]);
            } else {
                setError(`Failed to process ${file.name}. See console for details.`);
            }
        } catch (e) {
            console.error(`Error processing file ${file.name}`, e);
            setError(`An error occurred while processing ${file.name}.`);
        }
    }

    setIsLoading(false);
  }, [files]);

  return (
    <div className="min-h-screen container mx-auto p-4 sm:p-6 lg:p-8">
      <header className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800">Kimpact Development Initiative BIP Data Extractor</h1>
        <p className="text-lg text-gray-600 mt-2">Automate data entry from election result sheets using AI.</p>
      </header>

      <main>
        <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-lg border border-gray-200">
          <div className="flex flex-col items-center justify-center w-full">
            <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <FileUploadIcon className="w-10 h-10 mb-4 text-green-600" />
                <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                <p className="text-xs text-gray-500">PNG, JPG, or WEBP files</p>
                {files.length > 0 && <p className="mt-4 text-sm font-medium text-green-700">{files.length} file(s) selected</p>}
              </div>
              <input id="dropzone-file" type="file" className="hidden" multiple accept="image/png, image/jpeg, image/webp" onChange={handleFileChange} />
            </label>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={processImages}
              disabled={files.length === 0 || isLoading}
              className="w-full sm:w-auto flex items-center justify-center px-6 py-3 text-base font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
            >
              {isLoading && <LoaderIcon className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />}
              {isLoading ? `Processing ${progress.current}/${progress.total}...` : 'Process Images'}
            </button>
            
            {csvUrl && !isLoading ? (
                <a
                    href={csvUrl}
                    download="election_data.csv"
                    className="w-full sm:w-auto text-center px-6 py-3 text-base font-medium text-green-700 bg-green-100 border border-transparent rounded-md hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-all"
                >
                    Download CSV
                </a>
            ) : (
                <button
                    disabled={true}
                    className="w-full sm:w-auto px-6 py-3 text-base font-medium text-green-700 bg-green-100 border border-transparent rounded-md disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed transition-all"
                    >
                    Download CSV
                </button>
            )}
          </div>
          {error && <p className="mt-4 text-center text-red-600">{error}</p>}
        </div>

        <div className="mt-12">
            <ResultsTable data={extractedData} allParties={getAllParties()} />
        </div>
      </main>
    </div>
  );
}

export default App;