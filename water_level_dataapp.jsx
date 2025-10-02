import React, { useState, useEffect, useCallback } from 'react';
import { LogInIcon, MapPinIcon, CameraIcon, CheckCircleIcon, XCircleIcon, GaugeCircleIcon, ListChecksIcon, RefreshCcwIcon, WifiOffIcon, WifiIcon, UploadIcon, LockIcon, ZapIcon, HistoryIcon, HardHatIcon } from 'lucide-react';

// === CONSTANTS AND MOCK DATA ===
const APP_STORAGE_KEY = 'cwc_audit_logs';
const GEO_FENCE_RADIUS_M = 50; 
const MOCK_SITE_COORDS = { lat: 26.4499, lon: 80.3319 }; 
const MOCK_USER_GOOD_COORDS = { lat: 26.44993, lon: 80.33192 }; 
const MOCK_USER_BAD_COORDS = { lat: 26.4505, lon: 80.3325 }; 

const MOCK_SITES = [
    { id: 'Ganga_KN_001', name: 'Ganga - Kanpur', status: 'YELLOW', coords: MOCK_SITE_COORDS, lastReading: 'Pending (Due 11:00)' },
    { id: 'Yamuna_DL_005', name: 'Yamuna - Delhi', status: 'GREEN', coords: { lat: 28.613, lon: 77.209 }, lastReading: '80.2m (10:16 AM)' },
    { id: 'Godavari_MH_010', name: 'Godavari - Nashik', status: 'RED', coords: { lat: 19.997, lon: 73.789 }, lastReading: 'Skipped (06:00 AM)' },
];

/**
 * Mocks the distance calculation.
 */
const calculateDistance = (p1, p2) => {
    // In a real app, this would be a precise native calculation.
    if (p1.lat === MOCK_USER_GOOD_COORDS.lat) return 3.0; 
    return 105.0; 
};

// --- GLOBAL FIREBASE BOILERPLATE (Kept for future integration) ---
// This part is included to adhere to the standard file format but the data
// persistence logic below uses localStorage for immediate prototyping.
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const setupFirebase = () => {
    try {
        const firebaseConfig = JSON.parse(typeof __firebase_config !== 'undefined' ? __firebase_config : '{}');
        if (Object.keys(firebaseConfig).length === 0) return null;

        const app = initializeApp(firebaseConfig);
        const firestore = getFirestore(app);
        const firebaseAuth = getAuth(app);
        
        const signIn = async () => {
            if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                await signInWithCustomToken(firebaseAuth, __initial_auth_token);
            } else {
                await signInAnonymously(firebaseAuth);
            }
        };
        signIn().catch(error => {
            console.error("Firebase Auth Error:", error);
        });
        return { app, firestore, firebaseAuth };

    } catch (error) {
        console.error("Error initializing Firebase:", error);
        return null;
    }
};

// --- HELPER COMPONENTS ---

// Non-blocking Toast Message System
const Toast = ({ message }) => {
    return (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 p-3 bg-slate-900 border-2 border-emerald-500 rounded-xl shadow-2xl text-sm font-semibold text-white transition duration-300 ease-out transform scale-100 flex items-center">
            <HardHatIcon size={16} className="text-yellow-400 mr-2" />
            {message}
        </div>
    );
};

// Function to mock a cryptographic hash (for audit integrity)
const generatePhotoHash = () => {
    // In a real app, this would be a SHA-256 hash of the image binary.
    return 'HASH-' + Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 6);
};


// --- SCREEN COMPONENTS ---

// Screen 1: Login & Authentication
const LoginScreen = ({ onLogin }) => {
    const [userId, setUserId] = useState('agent102');
    const [password, setPassword] = useState('cwcpass');

    const handleLogin = (e) => {
        e.preventDefault();
        // Mocking successful login for the single agent
        if (userId === 'agent102' && password === 'cwcpass') {
            onLogin({ userId, name: "Field Agent Sharma" });
        }
    };

    return (
        <div className="p-6 h-full flex flex-col justify-center items-center bg-slate-900 text-white">
            <LockIcon size={48} className="text-blue-400 mb-6" />
            <h1 className="text-3xl font-bold mb-8 text-center">CWC Secure Login</h1>
            <form onSubmit={handleLogin} className="w-full max-w-sm space-y-4">
                <input
                    type="text"
                    placeholder="User ID / Employee ID"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="w-full p-4 rounded-xl bg-slate-800 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-400 border-none transition duration-150 shadow-inner"
                    required
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-4 rounded-xl bg-slate-800 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-400 border-none transition duration-150 shadow-inner"
                    required
                />
                <button
                    type="submit"
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg transition duration-200 flex items-center justify-center text-lg shadow-emerald-800/50"
                >
                    <LogInIcon className="mr-2" size={20} /> Securely Log In
                </button>
            </form>
        </div>
    );
};

// Screen 2: Site Selection & Status
const SiteSelectionScreen = ({ user, onSelectSite, onShowAuditQueue }) => {
    return (
        <div className="p-6 h-full flex flex-col bg-slate-50">
            <div className="flex justify-between items-center mb-6 border-b pb-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Assigned Sites</h1>
                    <p className='text-sm text-slate-500'>Welcome, {user.name.split(' ')[2]}.</p>
                </div>
                <button 
                    onClick={onShowAuditQueue}
                    className="p-3 bg-blue-500 rounded-xl text-white shadow-md hover:bg-blue-600 transition flex items-center text-sm"
                >
                    <HistoryIcon size={18} className='mr-1' /> Audit Queue
                </button>
            </div>
            
            <p className="text-sm text-slate-600 mb-4">Tap the site you are at to start the geo-verification.</p>

            <div className="space-y-4 flex-grow overflow-y-auto">
                {MOCK_SITES.map(site => (
                    <div
                        key={site.id}
                        onClick={() => onSelectSite(site)}
                        className={`p-5 rounded-xl shadow-lg transition duration-200 cursor-pointer 
                            ${site.status === 'RED' ? 'bg-red-50 border-red-500 hover:bg-red-100' : 
                             site.status === 'YELLOW' ? 'bg-amber-50 border-amber-500 hover:bg-amber-100' :
                             'bg-emerald-50 border-emerald-500 hover:bg-emerald-100'} border-l-8`}
                    >
                        <h2 className="text-xl font-semibold text-slate-800">{site.name}</h2>
                        <p className="text-sm mt-1 flex items-center text-slate-600">
                            <ListChecksIcon size={16} className="mr-2" />
                            Status: <span className="font-medium ml-1">{site.lastReading}</span>
                        </p>
                        <div className={`mt-2 px-3 py-1 inline-block text-xs font-bold rounded-full text-white 
                            ${site.status === 'RED' ? 'bg-red-500' : site.status === 'YELLOW' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        >
                            {site.status} Priority
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// Screen 3: Geo-Authentication Check (The Security Gate)
const GeoAuthScreen = ({ selectedSite, onGeoAuthSuccess, onGoBack }) => {
    const [isChecking, setIsChecking] = useState(true);
    const [distance, setDistance] = useState(null);
    const [isQrScanned, setIsQrScanned] = useState(false);
    const [userCoords, setUserCoords] = useState(MOCK_USER_GOOD_COORDS); 

    const isWithinGeofence = distance !== null && distance <= GEO_FENCE_RADIUS_M;
    const isReadyForCapture = isWithinGeofence && isQrScanned; 
    
    useEffect(() => {
        setIsChecking(true);
        // Simulate GPS check delay
        const timer = setTimeout(() => {
            const calculatedDistance = calculateDistance(userCoords, selectedSite.coords);
            setDistance(calculatedDistance);
            setIsChecking(false);
        }, 1200);
        return () => clearTimeout(timer);
    }, [userCoords, selectedSite.coords]);

    const handleQrScan = () => {
        // Mock successful QR code scan where the ID matches the selectedSite.
        setIsQrScanned(true);
    };

    const handleMockLocationToggle = (forceGood) => {
        if (forceGood) {
            setUserCoords(MOCK_USER_GOOD_COORDS);
        } else {
            setUserCoords(MOCK_USER_BAD_COORDS);
        }
        setIsChecking(true);
        setDistance(null);
        setIsQrScanned(false);
    };

    return (
        <div className="p-6 h-full flex flex-col bg-slate-100">
            <h1 className="text-2xl font-bold text-slate-800 mb-6 border-b pb-3 flex items-center">
                <LockIcon size={24} className='mr-2 text-red-500' /> Security Gate: {selectedSite.name}
            </h1>
            
            <div className="bg-white p-6 rounded-xl shadow-lg flex-grow space-y-5">
                
                {/* Geofence Status */}
                <div className={`p-4 rounded-xl border-l-4 ${isChecking ? 'bg-blue-100 border-blue-500' : isWithinGeofence ? 'bg-emerald-100 border-emerald-500' : 'bg-red-100 border-red-500'}`}>
                    <div className="flex items-center font-bold">
                        <MapPinIcon size={20} className="mr-3" />
                        Live GPS Check:
                    </div>
                    <p className="mt-2 text-sm text-slate-700">
                        {isChecking ? (
                            <span className="animate-pulse font-medium text-blue-600">Acquiring High-Accuracy Fix...</span>
                        ) : isWithinGeofence ? (
                            <span className='font-semibold text-emerald-700'>Location Verified: {distance.toFixed(1)}m from center.</span>
                        ) : (
                            <span className='font-semibold text-red-700'>WARNING: OUTSIDE ZONE ({distance.toFixed(1)}m away).</span>
                        )}
                    </p>
                </div>

                {/* Mock location toggles for demo */}
                <div className="flex justify-between space-x-2">
                    <button onClick={() => handleMockLocationToggle(false)} className="flex-1 py-2 text-xs bg-red-100 text-red-600 font-semibold rounded-lg border border-red-300 hover:bg-red-200 transition">
                        Mock: Force Failure (Outside)
                    </button>
                    <button onClick={() => handleMockLocationToggle(true)} className="flex-1 py-2 text-xs bg-emerald-100 text-emerald-600 font-semibold rounded-lg border border-emerald-300 hover:bg-emerald-200 transition">
                        Mock: Force Success (Inside)
                    </button>
                </div>

                {/* QR Code Validation */}
                <div className="border-t pt-4">
                    <h3 className="font-bold text-slate-800 mb-2 flex items-center"><CameraIcon size={18} className='mr-2'/> Secondary Validation (Visual Proof)</h3>
                    {!isQrScanned ? (
                        <button 
                            onClick={handleQrScan} 
                            disabled={!isWithinGeofence} 
                            className={`w-full py-3 font-semibold rounded-xl transition duration-200 flex items-center justify-center ${!isWithinGeofence ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md'}`}
                        >
                            <CameraIcon size={20} className="inline mr-2" /> Scan Site QR Code
                        </button>
                    ) : (
                        <p className="text-emerald-600 font-semibold flex items-center p-3 bg-emerald-50 rounded-lg">
                            <CheckCircleIcon size={18} className="mr-2" /> Site QR Code Scanned & Matched.
                        </p>
                    )}
                </div>
            </div>

            {/* Submission Gating */}
            <div className="mt-6 flex flex-col space-y-2">
                <button
                    onClick={onGeoAuthSuccess}
                    disabled={!isReadyForCapture}
                    className={`w-full py-4 font-bold rounded-xl shadow-lg transition duration-200 text-lg flex items-center justify-center 
                        ${isReadyForCapture ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-800/50' : 'bg-slate-300 text-slate-500 cursor-not-allowed'}`}
                >
                    {isReadyForCapture ? (
                        <>
                            <CheckCircleIcon className="mr-2" size={20} /> Geo-Verified: Proceed to Capture
                        </>
                    ) : (
                        <>
                            <XCircleIcon className="mr-2" size={20} /> Mandatory Security Check Pending
                        </>
                    )}
                </button>
                <button onClick={onGoBack} className="w-full text-sm text-slate-500 hover:text-slate-800 transition">
                    &larr; Back to Site List
                </button>
            </div>
        </div>
    );
};


// Screen 4: Data Submission & Live Capture (The Audit Log Creator)
const DataCaptureScreen = ({ selectedSite, user, onSubmissionComplete, onSetAppMessage }) => {
    const [reading, setReading] = useState('');
    const [isPhotoTaken, setIsPhotoTaken] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    const metadata = {
        timestamp: new Date().toISOString(),
        gpsLat: MOCK_USER_GOOD_COORDS.lat.toFixed(6), // Locked to verified location
        gpsLon: MOCK_USER_GOOD_COORDS.lon.toFixed(6),
        siteId: selectedSite.id,
    };

    const handlePhotoCapture = () => {
        // Live Camera Lock: Gallery access disabled. Generates hash immediately.
        setIsPhotoTaken(true);
        onSetAppMessage("📸 Live Camera Locked: Photo captured and hash generated.");
    };

    /**
     * @description Calls the Gemini API to analyze the reading value against mock historical context.
     */
    const handleAnalyzeReading = async () => {
        if (!reading || isNaN(parseFloat(reading))) {
            onSetAppMessage("⚠️ Enter a valid water level reading (e.g., 5.32) to analyze.");
            return;
        }

        setIsAnalyzing(true);
        setAnalysisResult(null);

        // --- MOCK CONTEXTUAL DATA FOR LLM ---
        const mockContext = {
            'Ganga_KN_001': { safetyThreshold: 7.0, averageRange: '4.5m to 6.5m', extremeLow: 3.0 },
            'Yamuna_DL_005': { safetyThreshold: 85.0, averageRange: '78.0m to 83.0m', extremeLow: 75.0 },
            'Godavari_MH_010': { safetyThreshold: 10.0, averageRange: '5.0m to 9.0m', extremeLow: 4.0 }
        };

        const context = mockContext[selectedSite.id] || mockContext['Godavari_MH_010'];
        const currentReading = parseFloat(reading);

        const systemPrompt = `You are a Hydro-Informatics Specialist. Your task is to provide a very brief, single-sentence assessment of a river site reading based on the provided context. Do not use markdown formatting. The assessment must be concise and actionable.`;
        const userQuery = `Site: ${selectedSite.name} (${selectedSite.id}). Current Reading: ${currentReading} meters.
        Historical Context: Safety/Flood Threshold: ${context.safetyThreshold}m. Normal Average Range: ${context.averageRange}. Extreme Low: ${context.extremeLow}m.

        Generate a concise assessment (one sentence only). Start with a status word like "NORMAL", "LOW ALERT", or "HIGH ALERT".`;

        const apiKey = "";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

        const payload = {
            contents: [{ parts: [{ text: userQuery }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] },
        };

        try {
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const result = await response.json();
            const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "Analysis failed to produce a result.";
            setAnalysisResult(text);

        } catch (error) {
            console.error("Gemini API Error:", error);
            onSetAppMessage("❌ Error: Could not perform real-time AI analysis.");
            setAnalysisResult("Error: Analysis failed due to network or API issue.");
        } finally {
            setIsAnalyzing(false);
        }
    };
    
    const handleSubmit = () => {
        if (!isPhotoTaken || !reading) {
            onSetAppMessage("⚠️ Please enter a reading and capture the live photo before submitting.");
            return;
        }

        setIsSubmitting(true);
        // --- MANDATORY METADATA STAMPING & PHOTO HASHING ---
        const photoHash = generatePhotoHash(); 
        
        const finalAuditLog = {
            id: Date.now(), // Unique local ID
            ...metadata,
            readingValue: parseFloat(reading),
            aiAnalysis: analysisResult || "N/A (Analysis Skipped)", 
            photoHash: photoHash, // Immutable Integrity Proof
            submittedBy: user.userId,
            syncStatus: 'Pending', // All logs start here
            siteName: selectedSite.name,
        };

        console.log("--- FINAL IMMUTABLE AUDIT LOG CREATED ---", finalAuditLog);
        
        setTimeout(() => {
            setIsSubmitting(false);
            onSubmissionComplete(finalAuditLog);
            // Reset for next reading
            setReading('');
            setIsPhotoTaken(false);
            setAnalysisResult(null);
        }, 1000);
    };

    return (
        <div className="p-4 h-full flex flex-col bg-slate-900 text-white">
            <h1 className="text-2xl font-bold text-blue-300 mb-4 flex items-center">
                <GaugeCircleIcon size={24} className="mr-2" /> Data Capture: {selectedSite.name}
            </h1>
            <p className='text-sm text-slate-400 mb-4'>Fusing reading, visual proof, and metadata into a secure Audit Log.</p>

            {/* Reading Input & AI Analysis */}
            <div className="bg-slate-800 p-4 rounded-xl mb-4 space-y-3">
                <p className='text-xs text-blue-400 font-bold'>1. Reading Input</p>
                <input
                    type="number"
                    step="0.01"
                    placeholder="Water Level (m): [e.g., 5.32]"
                    value={reading}
                    onChange={(e) => {setReading(e.target.value); setAnalysisResult(null);}} 
                    className="w-full p-3 rounded-lg bg-slate-700 text-yellow-300 placeholder-slate-400 text-xl font-bold border-none"
                    required
                />
                <button
                    onClick={handleAnalyzeReading}
                    disabled={isAnalyzing || !reading || isNaN(parseFloat(reading))}
                    className={`w-full py-2 font-bold rounded-xl shadow transition duration-200 flex items-center justify-center text-sm
                        ${isAnalyzing ? 'bg-indigo-700 text-white cursor-wait' : 'bg-indigo-500 hover:bg-indigo-600 text-white'}`}
                >
                    {/* FIXED: Wrapped adjacent elements in a React Fragment (<></>) to resolve the JSX compilation error */}
                    {isAnalyzing ? (
                        <>
                            <RefreshCcwIcon className="mr-2 animate-spin" size={16} /> Running AI Analysis...
                        </>
                    ) : (
                        <>
                            <ZapIcon className="mr-2" size={16} /> ✨ Analyze Reading Context
                        </>
                    )}
                </button>
                {analysisResult && (
                    <p className={`p-3 rounded-lg text-xs font-semibold 
                        ${analysisResult.toUpperCase().includes('ALERT') || analysisResult.toUpperCase().includes('WARNING') ? 'bg-red-200 text-red-800 border-l-4 border-red-600' : 'bg-slate-700 text-yellow-300'}`}>
                        <span className='font-bold mr-1'>AI Assessment:</span> {analysisResult}
                    </p>
                )}
            </div>

            {/* Live Camera View */}
            <div className="relative flex-grow bg-slate-800 rounded-xl overflow-hidden shadow-2xl flex items-center justify-center mb-6">
                 <p className='absolute top-2 left-2 px-2 py-1 bg-slate-900/70 text-blue-400 text-xs font-bold rounded-full'>LIVE CAMERA LOCK</p>
                {!isPhotoTaken ? (
                    <div className="text-center p-6">
                        <CameraIcon size={40} className="text-slate-500 mb-3" />
                        <p className="text-lg font-semibold text-slate-300">ACTIVATE CAMERA</p>
                        <p className="text-sm text-slate-500 mt-1">Gallery Access Disabled for Audit Integrity.</p>
                    </div>
                ) : (
                    <div className="text-center p-6">
                         <img 
                            src="https://placehold.co/400x300/1e293b/a5b4fc?text=LIVE+GAUGE+PHOTO" 
                            alt="Live Capture" 
                            className="w-full h-auto rounded-lg border-2 border-emerald-400" 
                            onError={(e) => { e.target.onerror = null; e.target.src="https://placehold.co/400x300/1e293b/a5b4fc?text=LIVE+GAUGE+PHOTO"; }}
                        />
                        <p className="text-emerald-400 mt-3 font-semibold flex items-center justify-center">
                            <CheckCircleIcon size={18} className="mr-2" /> Photo Captured. Ready to Stamp.
                        </p>
                    </div>
                )}
                
                {/* Action Button */}
                <button 
                    onClick={handlePhotoCapture}
                    disabled={isPhotoTaken}
                    className={`absolute bottom-4 ${isPhotoTaken ? 'bg-slate-600' : 'bg-red-600 hover:bg-red-700'} text-white p-4 rounded-full shadow-xl`}
                >
                    <CameraIcon size={30} />
                </button>
            </div>


            <div className="bg-slate-800 p-4 rounded-xl mb-6 text-sm">
                <p className='text-xs text-blue-400 font-bold mb-2'>3. Immutable Metadata Stamp (CANNOT BE EDITED)</p>
                <div className="flex justify-between text-slate-300 text-xs">
                    <p>Time: {new Date().toLocaleTimeString()}</p>
                    <p>GPS: {metadata.gpsLat}, {metadata.gpsLon}</p>
                    <p>Agent: {user.userId}</p>
                </div>
            </div>

            {/* Final Submit Button */}
            <button
                onClick={handleSubmit}
                disabled={!isPhotoTaken || !reading || isSubmitting}
                className={`w-full py-4 font-bold rounded-xl shadow-lg transition duration-200 text-lg flex items-center justify-center 
                    ${!isPhotoTaken || !reading || isSubmitting ? 'bg-slate-600 text-slate-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-800/50'}`}
            >
                {isSubmitting ? (
                    <RefreshCcwIcon className="mr-2 animate-spin" size={20} />
                ) : (
                    <UploadIcon className="mr-2" size={20} />
                )}
                {isSubmitting ? "Creating Secure Audit Log..." : "Capture & Submit Audit Log"}
            </button>
        </div>
    );
};

// Screen 5 & 6: Offline Queue / Sync Status and History
const AuditQueueScreen = ({ logs, onGoBack, onRunSync }) => {
    const isOnline = navigator.onLine;
    const pendingQueue = logs.filter(log => log.syncStatus === 'Pending');
    const syncedHistory = logs.filter(log => log.syncStatus === 'Synced').sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    return (
        <div className="p-6 h-full flex flex-col bg-slate-50">
            <h1 className="text-2xl font-bold text-slate-800 mb-6 flex items-center border-b pb-3">
                <HistoryIcon className="mr-2 text-blue-600" size={24} /> Digital Audit Trail
            </h1>

            {/* Sync Status Bar */}
            <div className={`p-4 rounded-xl mb-4 shadow-md flex justify-between items-center ${isOnline ? 'bg-emerald-100 border-l-4 border-emerald-600' : 'bg-red-100 border-l-4 border-red-600'}`}>
                <div className="flex items-center">
                    {isOnline ? <WifiIcon className="text-emerald-600 mr-2" /> : <WifiOffIcon className="text-red-600 mr-2" />}
                    <p className={`font-bold ${isOnline ? 'text-emerald-800' : 'text-red-800'}`}>
                        {isOnline ? 'ONLINE: Ready for Background Sync' : 'OFFLINE: Local Persistence Active'}
                    </p>
                </div>
                <span className="font-bold text-lg text-slate-700">{pendingQueue.length} Pending</span>
            </div>
            
            {/* Sync Action */}
            {isOnline && pendingQueue.length > 0 && (
                <button
                    onClick={onRunSync}
                    className="w-full py-3 mb-4 bg-yellow-500 hover:bg-yellow-600 text-slate-800 font-bold rounded-xl shadow-md transition flex items-center justify-center text-sm"
                >
                    <RefreshCcwIcon className="mr-2" size={16} /> Mock: Run Background Sync ({pendingQueue.length})
                </button>
            )}

            <h2 className="text-xl font-semibold text-slate-700 mb-3">Offline Queue (Pending Upload)</h2>
            <div className="space-y-3 pb-4 border-b border-dashed">
                {pendingQueue.length === 0 ? (
                    <p className='text-sm text-slate-500 text-center py-4 bg-white rounded-lg'>No pending logs. All data synced or ready for upload.</p>
                ) : (
                    pendingQueue.map((log, index) => (
                        <div key={log.id} className="p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded-lg shadow-sm">
                            <p className="font-semibold text-slate-800">{log.siteName} &mdash; {log.readingValue} m</p>
                            <p className="text-xs text-slate-600">Captured: {new Date(log.timestamp).toLocaleTimeString()} | Hash: <span className='font-mono'>{log.photoHash.slice(0, 15)}...</span></p>
                            <p className="text-xs text-red-500 font-medium mt-1">Status: PENDING CLOUD UPLOAD</p>
                        </div>
                    ))
                )}
            </div>

            <h2 className="text-xl font-semibold text-slate-700 mt-4 mb-3 flex items-center">Synced History <CheckCircleIcon size={18} className='ml-2 text-emerald-600'/></h2>
            <div className="space-y-3 flex-grow overflow-y-auto">
                {syncedHistory.length === 0 ? (
                    <p className='text-sm text-slate-500 text-center py-4 bg-white rounded-lg'>No successful submission history yet.</p>
                ) : (
                    syncedHistory.map((log) => (
                        <div key={log.id} className="p-4 bg-emerald-50 border-l-4 border-emerald-500 rounded-lg shadow-sm">
                            <p className="font-semibold text-slate-800">{log.siteName} &mdash; {log.readingValue} m</p>
                            <p className="text-xs text-slate-600">Synced: {new Date(log.timestamp).toLocaleDateString()} at {new Date(log.timestamp).toLocaleTimeString()}</p>
                            <p className="text-xs text-blue-600 font-medium">AI Context: {log.aiAnalysis.slice(0, 60)}...</p>
                        </div>
                    ))
                )}
            </div>

            <button onClick={onGoBack} className="mt-6 w-full py-3 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl transition">
                &larr; Return to Site List
            </button>
        </div>
    );
};

// --- MAIN APP COMPONENT ---

export default function App() {
    // === STATE MANAGEMENT ===
    const [view, setView] = useState('login'); 
    const [user, setUser] = useState(null);
    const [selectedSite, setSelectedSite] = useState(null);
    const [logs, setLogs] = useState([]); // Combined state for Pending Queue and Synced History
    const [appMessage, setAppMessage] = useState(null); 

    // Initialize Firebase (for boilerplate adherence)
    useEffect(() => {
        setupFirebase();
    }, []);

    // Load logs from localStorage on startup (Offline Persistence)
    useEffect(() => {
        const storedLogs = localStorage.getItem(APP_STORAGE_KEY);
        if (storedLogs) {
            setLogs(JSON.parse(storedLogs));
        }
    }, []);

    // Save logs to localStorage whenever logs change
    useEffect(() => {
        if (logs.length > 0) {
             localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(logs));
        }
    }, [logs]);

    // Handle submission: Add new log to the queue
    const handleSubmissionComplete = useCallback((auditLog) => {
        setLogs(prev => [...prev, auditLog]);
        setAppMessage(`✅ Audit Log created for ${auditLog.siteId}. Added to Sync Queue.`); 
        setTimeout(() => setAppMessage(null), 3000); 
        setView('sites'); 
    }, []);

    // Mock sync function: Moves all 'Pending' items to 'Synced'
    const handleRunSync = () => {
        if (logs.filter(l => l.syncStatus === 'Pending').length === 0) {
            setAppMessage("Nothing to sync. Queue is clear.");
            return;
        }

        const updatedLogs = logs.map(log => 
            log.syncStatus === 'Pending' ? { ...log, syncStatus: 'Synced' } : log
        );
        setLogs(updatedLogs);
        setAppMessage(`🌐 SUCCESS: ${logs.filter(l => l.syncStatus === 'Pending').length} logs synced to the cloud!`);
        setTimeout(() => setAppMessage(null), 3000); 
    };

    // Conditional Rendering based on view state
    const renderScreen = () => {
        switch (view) {
            case 'login':
                return <LoginScreen onLogin={(u) => { setUser(u); setView('sites'); }} />;
            case 'sites':
                return <SiteSelectionScreen user={user} onSelectSite={(s) => { setSelectedSite(s); setView('geo-auth'); }} onShowAuditQueue={() => setView('audit-queue')} />;
            case 'geo-auth':
                return <GeoAuthScreen 
                            selectedSite={selectedSite} 
                            onGeoAuthSuccess={() => setView('capture')}
                            onGoBack={() => setView('sites')}
                        />;
            case 'capture':
                return <DataCaptureScreen 
                            selectedSite={selectedSite} 
                            user={user} 
                            onSubmissionComplete={handleSubmissionComplete} 
                            onSetAppMessage={setAppMessage} 
                        />;
            case 'audit-queue':
                return <AuditQueueScreen 
                            logs={logs} 
                            onGoBack={() => setView('sites')} 
                            onRunSync={handleRunSync}
                        />;
            default:
                return <LoginScreen onLogin={(u) => { setUser(u); setView('sites'); }} />;
        }
    };

    return (
        <div className="flex justify-center items-start min-h-screen bg-slate-200 p-4 font-[Inter]">
            {/* Mock Mobile Device Container */}
            <div className="w-full max-w-sm h-[90vh] bg-white rounded-3xl shadow-2xl border-[10px] border-slate-700 overflow-hidden relative">
                {renderScreen()}
            </div>
            {appMessage && <Toast message={appMessage} />}
        </div>
    );
}
