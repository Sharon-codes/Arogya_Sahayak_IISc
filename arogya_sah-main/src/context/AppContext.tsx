import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { AppState, MedicineTrack, DailyLog, User, Doctor, DailyCheckIn, ChatMessage, Appointment } from '../types';

type Action =
  | { type: 'LOGIN'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'ADD_PATIENT'; payload: { patient: User; doctorId: string } }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'UPDATE_DOCTOR'; payload: Doctor }
  | { type: 'ADD_TRACK'; payload: MedicineTrack }
  | { type: 'UPDATE_TRACK'; payload: MedicineTrack }
  | { type: 'DELETE_TRACK'; payload: string }
  | { type: 'LOG_MEDICINE'; payload: DailyLog }
  | { type: 'ADD_DOCTOR'; payload: Doctor }
  | { type: 'ADD_APPOINTMENT'; payload: Appointment }
  | { type: 'UPDATE_APPOINTMENT'; payload: Appointment }
  | { type: 'ADD_CHECK_IN'; payload: DailyCheckIn }
  | { type: 'ADD_CHAT_MESSAGE'; payload: ChatMessage }
  | { type: 'TOGGLE_THEME' }
  | { type: 'SET_LANGUAGE'; payload: string }
  | { type: 'SET_SHOW_DAILY_CHECK_IN'; payload: boolean }
  | { type: 'SET_LAST_CHECKIN_PROMPT_DATE'; payload: string }
  | { type: 'LOAD_DATA'; payload: Partial<AppState> };

const demoDoctor: Doctor = {
  id: 'doc_khushi',
  name: 'Khushi Mhamane',
  email: 'khushi@arogyasahayak.com',
  specialization: 'General Physician',
  patients: ['pat_sharon'],
  licenseNumber: 'DOC-KHUSHI-01',
  password: 'password123'
};

const demoPatient: User = {
  id: 'pat_sharon',
  name: 'Sharon Melhi',
  email: 'sharon@gmail.com',
  userType: 'patient',
  assignedDoctor: 'doc_khushi',
  language: 'en',
  password: 'password123', // Added for demo login
  isProfileComplete: true,
  carePartnerName: 'Dominic',
  carePartnerPhone: '+919876543210', // Updated to E.164 format for matching
  carePartnerPermissions: {
    appointments: true,
    doctorNotes: true,
    adherence: true,
    prescriptions: true
  }
};

const demoCarePartner: User = {
  id: 'cp_dominic',
  name: 'Dominic',
  email: 'dominic@gmail.com',
  userType: 'carePartner',
  linkedPatientId: 'pat_sharon',
  language: 'en',
  password: 'password123' // Added for demo login
};

// Demo Medications
const demoTracks: MedicineTrack[] = [
  {
    id: 'track_1',
    patientId: 'pat_sharon',
    condition: 'Viral Fever',
    medicines: [
      { id: 'med_1', name: 'Paracetamol', dosage: '500mg', frequency: '2 times daily', timings: ['09:00', '21:00'] }
    ],
    startDate: new Date(),
    isActive: true,
    completionRate: 0,
    assignedBy: 'doc_khushi'
  },
  {
    id: 'track_2',
    patientId: 'pat_sharon',
    condition: 'Bacterial Infection',
    medicines: [
      { id: 'med_2', name: 'Amoxicillin', dosage: '250mg', frequency: '3 times daily', timings: ['09:00', '14:00', '21:00'] }
    ],
    startDate: new Date(),
    isActive: true,
    completionRate: 0,
    assignedBy: 'doc_khushi'
  }
];

// Demo Appointments
const demoAppointments: Appointment[] = [
  {
    id: 'appt_1',
    patientId: 'pat_sharon',
    doctorId: 'doc_khushi',
    title: 'Follow-up Visit',
    date: new Date(new Date().setDate(new Date().getDate() + 1)), // Tomorrow
    notes: 'Regular checkup for fever progress.'
  }
];

const initialState: AppState = {
  user: null, // Start at Login Page
  users: [demoPatient, demoCarePartner],
  tracks: demoTracks,
  dailyLogs: [],
  doctors: [
    demoDoctor,
    { id: 'doc_1', name: 'Emily Carter', email: 'emily.carter@clinic.com', specialization: 'Cardiology', patients: [], licenseNumber: 'DOC001' },
    { id: 'doc_2', name: 'Ben Adams', email: 'ben.adams@clinic.com', specialization: 'General Medicine', patients: [], licenseNumber: 'DOC002' },
  ],
  appointments: demoAppointments,
  dailyCheckIns: [],
  chatHistory: [],
  isAuthenticated: false, // Start at Login Page
  theme: 'light',
  language: 'en',
  showDailyCheckIn: true,
  lastCheckinPromptDate: undefined,
};

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOGIN':
      return { ...state, user: action.payload, isAuthenticated: true, language: action.payload.language || state.language };
    case 'LOGOUT':
      // Preserve all data, only clear session
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        showDailyCheckIn: true,
      };
    case 'ADD_PATIENT': {
      const { patient, doctorId } = action.payload;
      // Avoid adding patient with duplicate ID
      if (state.users.some(u => u.id === patient.id)) {
        return state;
      }
      return {
        ...state,
        users: [...state.users, patient],
        doctors: state.doctors.map(doc =>
          doc.id === doctorId ? { ...doc, patients: [...doc.patients, patient.id] } : doc
        ),
      };
    }
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map(u => u.id === action.payload.id ? action.payload : u),
        user: state.user?.id === action.payload.id ? action.payload : state.user,
      };
    case 'ADD_TRACK':
      return { ...state, tracks: [...state.tracks, action.payload] };
    case 'UPDATE_TRACK':
      return { ...state, tracks: state.tracks.map(t => t.id === action.payload.id ? action.payload : t) };
    case 'DELETE_TRACK':
      return { ...state, tracks: state.tracks.filter(t => t.id !== action.payload) };
    case 'LOG_MEDICINE':
      return {
        ...state,
        dailyLogs: [
          ...state.dailyLogs.filter(log => !(log.medicineId === action.payload.medicineId && log.date === action.payload.date && log.timing === action.payload.timing)),
          action.payload
        ],
      };
    case 'ADD_DOCTOR':
      if (state.doctors.some(doc => doc.email === action.payload.email)) return state;
      return { ...state, doctors: [...state.doctors, action.payload] };
    case 'UPDATE_DOCTOR':
      return {
        ...state,
        doctors: state.doctors.map(d => d.id === action.payload.id ? action.payload : d),
        user: state.user?.id === action.payload.id && state.user.userType === 'doctor' ? { ...state.user, ...action.payload } as User : state.user,
      };
    case 'ADD_APPOINTMENT':
      return { ...state, appointments: [...state.appointments, action.payload] };
    case 'UPDATE_APPOINTMENT':
      return {
        ...state,
        appointments: state.appointments.map(appt => appt.id === action.payload.id ? action.payload : appt),
      };
    case 'ADD_CHECK_IN':
      return { ...state, dailyCheckIns: [...state.dailyCheckIns, action.payload] };
    case 'ADD_CHAT_MESSAGE': {
      const existingIndex = state.chatHistory.findIndex(chat => chat.id === action.payload.id);
      if (existingIndex > -1) {
        // Update the existing message with the AI response
        const updatedChatHistory = [...state.chatHistory];
        updatedChatHistory[existingIndex] = action.payload;
        return { ...state, chatHistory: updatedChatHistory };
      } else {
        // Add the new optimistic message
        return { ...state, chatHistory: [...state.chatHistory, action.payload] };
      }
    }
    case 'TOGGLE_THEME':
      return { ...state, theme: state.theme === 'light' ? 'dark' : 'light' };
    case 'SET_LANGUAGE':
      return { ...state, language: action.payload };
    case 'SET_SHOW_DAILY_CHECK_IN':
      return { ...state, showDailyCheckIn: action.payload };
    case 'SET_LAST_CHECKIN_PROMPT_DATE':
      return { ...state, lastCheckinPromptDate: action.payload };
    case 'LOAD_DATA':
      return { ...state, ...action.payload };
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<Action>;
} | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    // DEMO MODE: Local storage loading disabled to ensure fresh demo state on refresh
    /*
    const savedData = localStorage.getItem('arogyaSahayakData');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        // Rehydrate only the fields that are actual Date objects per entity
        if (parsedData.tracks) {
          parsedData.tracks = parsedData.tracks.map((t: any) => ({
            ...t,
            ...(t.startDate && { startDate: new Date(t.startDate) }),
            ...(t.endDate && { endDate: new Date(t.endDate) }),
            ...(t.updatedAt && { updatedAt: new Date(t.updatedAt) }),
            medicines: (t.medicines || []).map((m: any) => ({
              ...m,
              ...(m.endDate && { endDate: new Date(m.endDate) }),
            })),
          }));
        }
        if (parsedData.appointments) {
          parsedData.appointments = parsedData.appointments.map((a: any) => ({
            ...a,
            ...(a.date && { date: new Date(a.date) }),
          }));
        }
        if (parsedData.dailyCheckIns) {
          parsedData.dailyCheckIns = parsedData.dailyCheckIns.map((c: any) => ({
            ...c,
            // Keep c.date as the original YYYY-MM-DD string
            ...(c.timestamp && { timestamp: new Date(c.timestamp) }),
          }));
        }
        if (parsedData.chatHistory) {
          parsedData.chatHistory = parsedData.chatHistory.map((m: any) => ({
            ...m,
            ...(m.timestamp && { timestamp: new Date(m.timestamp) }),
          }));
        }
        dispatch({ type: 'LOAD_DATA', payload: parsedData });
      } catch (error) {
        console.error('Error loading saved data:', error);
      }
    }
    */
  }, []);

  useEffect(() => {
    localStorage.setItem('arogyaSahayakData', JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
    if (state.theme === 'light') {
      document.body.style.backgroundColor = '#F2EFE7';
    } else {
      document.body.style.backgroundColor = '#111827'; // gray-900
    }
  }, [state.theme]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
