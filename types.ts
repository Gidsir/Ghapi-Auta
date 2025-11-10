export interface PartyResult {
  party: string | null;
  votes: number | null;
  votesInWords: string | null;
}

export interface ElectionData {
  fileName: string;
  serialNumber: string | null;
  state: string | null;
  localGovernmentArea: string | null;
  registrationArea: string | null;
  pollingUnit: string | null;
  stateCode: string | null;
  lgaCode: string | null;
  regAreaCode: string | null;
  pollingUnitCode: string | null;
  votersOnRegister: number | null;
  accreditedVoters: number | null;
  ballotPapersIssued: number | null;
  unusedBallotPapers: number | null;
  spoiledBallotPapers: number | null;
  rejectedBallots: number | null;
  totalValidVotes: number | null;
  totalUsedBallotPapers: number | null;
  partyResults: PartyResult[];
  presidingOfficerName: string | null;
}
