import { GoogleGenAI, Type } from "@google/genai";
import { ElectionData } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        serialNumber: { type: Type.STRING, description: "S/N: 1379", nullable: true },
        state: { type: Type.STRING, description: "e.g., ANAMBRA", nullable: true },
        localGovernmentArea: { type: Type.STRING, description: "e.g., AWKA NORTH", nullable: true },
        registrationArea: { type: Type.STRING, description: "e.g., MGBAKWU I (ANEZIKE)", nullable: true },
        pollingUnit: { type: Type.STRING, description: "e.g., EZIOGWE VILLAGE SQUARE", nullable: true },
        stateCode: { type: Type.STRING, description: "e.g., 04", nullable: true },
        lgaCode: { type: Type.STRING, description: "e.g., 06", nullable: true },
        regAreaCode: { type: Type.STRING, description: "e.g., 11", nullable: true },
        pollingUnitCode: { type: Type.STRING, description: "e.g., 021", nullable: true },
        votersOnRegister: { type: Type.INTEGER, description: "Number of Voters on the Register", nullable: true },
        accreditedVoters: { type: Type.INTEGER, description: "Number of Accredited Voters", nullable: true },
        ballotPapersIssued: { type: Type.INTEGER, description: "Number of Ballot Papers Issued", nullable: true },
        unusedBallotPapers: { type: Type.INTEGER, description: "Number of Unused Ballot Papers", nullable: true },
        spoiledBallotPapers: { type: Type.INTEGER, description: "Number of Spoiled Ballot Papers", nullable: true },
        rejectedBallots: { type: Type.INTEGER, description: "Number of Rejected Ballots", nullable: true },
        totalValidVotes: { type: Type.INTEGER, description: "Number of Total Valid Votes", nullable: true },
        totalUsedBallotPapers: { type: Type.INTEGER, description: "Total Number of Used Ballot Papers", nullable: true },
        partyResults: {
            type: Type.ARRAY,
            description: "List of all political parties and their votes.",
            items: {
                type: Type.OBJECT,
                properties: {
                    party: { type: Type.STRING, description: "Party acronym, e.g., APC", nullable: true },
                    votes: { type: Type.INTEGER, description: "Votes in figures", nullable: true },
                    votesInWords: { type: Type.STRING, description: "Votes in words", nullable: true }
                },
                 required: ["party", "votes", "votesInWords"]
            }
        },
        presidingOfficerName: { type: Type.STRING, description: "Name of Presiding Officer, e.g., OKOLOGO GODWIN A", nullable: true }
    },
};

const fileToGenerativePart = (base64Data: string, mimeType: string) => {
  return {
    inlineData: {
      data: base64Data,
      mimeType
    },
  };
};

export const extractDataFromImage = async (file: File): Promise<ElectionData | null> => {
    try {
        const base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });

        const imagePart = fileToGenerativePart(base64Data, file.type);

        const prompt = `You are an expert Optical Character Recognition (OCR) system specialized in extracting data from Nigerian Independent National Electoral Commission (INEC) Form EC 8A for the Governorship Election. Analyze the provided image of the form and extract all the specified fields precisely. Pay close attention to handwriting. It is critical that for all code fields (stateCode, lgaCode, regAreaCode, pollingUnitCode), you extract the value as a text string, preserving any leading zeros (e.g., '021' must be "021"). If a value is not present, not applicable, or completely illegible, return null for that specific field. The party 'BP' appears to have a vote count of '0' that is circled; interpret this as zero. Extract the data strictly into the provided JSON schema.`;
        
        const result = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { text: prompt },
                    imagePart,
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            }
        });

        const jsonString = result.text;
        const parsedData = JSON.parse(jsonString);
        
        return { ...parsedData, fileName: file.name } as ElectionData;

    } catch (error) {
        console.error("Error processing image with Gemini:", error);
        return null;
    }
};