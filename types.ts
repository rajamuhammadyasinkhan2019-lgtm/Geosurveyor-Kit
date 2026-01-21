
export interface GPSLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface EconomicMineral {
  name: string;
  category: 'Gemstone' | 'Ore' | 'Industrial Mineral';
  economic_significance: string;
  mineralization_style: string;
  associated_alteration: string[];
}

export interface GOUAnalysis {
  analyst: string;
  gou_summary: {
    setting: string;
    location: string;
    primary_interpretation: string;
    secondary_interpretations: string[];
  };
  host_rock_environment: {
    lithology: string;
    tectonic_setting: string;
  };
  economic_mineralogy?: {
    identified_minerals: EconomicMineral[];
    total_potential: 'High' | 'Medium' | 'Low' | 'None';
  };
  structural_analysis: {
    structure_type: string;
    orientation: string;
    deformation_style: string;
    control_on_mineralization: string;
  };
  spectral_chemical_evidence: {
    spectral_features: string[];
    chemical_indicators: string[];
  };
  confidence: {
    score: string;
    heatmap_description: string;
  };
  uncertainty: string[];
  field_recommendations: string[];
  urdu_summary: string;
}

export interface FieldObservation {
  id: string;
  timestamp: number;
  location: GPSLocation | null;
  images: string[]; // Base64
  notes: string;
  spectralData?: string;
  chemicalData?: string;
  analysis?: GOUAnalysis;
}
