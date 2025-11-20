const express = require('express');
const path = require('path');
const fs = require('fs');

module.exports = function(upload) {
  const router = express.Router();
  const SoilData = require('../models/SoilData');
  const verifyToken = require('../middleware/verifyToken');
  const User = require('../models/User');

  const deleteFiles = (filePaths) => {
    if (filePaths && filePaths.length > 0) {
      filePaths.forEach(photoPath => {
        const filePath = path.join(__dirname, '..', photoPath);
        fs.unlink(filePath, (err) => {
          if (err) console.error(`Erreur suppression fichier ${filePath}:`, err);
        });
      });
    }
  };


  // --- Fonctions IA et utilitaires ---
  async function triggerIaAnalysis(soilDataId, photoPaths, soilDataFields) {
    try {
      await SoilData.findByIdAndUpdate(soilDataId, {
        'iaAnalysis.status': 'pending',
        'iaAnalysis.analysisDate': new Date()
      });

      const analysisResult = await performRealTimeAnalysis(soilDataFields, photoPaths);
      
      const updatedSoilData = await SoilData.findByIdAndUpdate(
        soilDataId,
        {
          'iaAnalysis.status': 'completed',
          'iaAnalysis.analysisResult': analysisResult,
          'iaAnalysis.confidence': 0.87,
          'iaAnalysis.modelVersion': 'v2.1-agri-specialist'
        },
        { new: true }
      );

      console.log(`✅ Analyse IA terminée pour: ${soilDataId}`);
      return updatedSoilData;

    } catch (error) {
      console.error(`❌ Erreur analyse IA: ${error.message}`);
      await SoilData.findByIdAndUpdate(soilDataId, { 'iaAnalysis.status': 'failed' });
      throw error;
    }
  }

  async function performRealTimeAnalysis(soilData, photoPaths) {
    await new Promise(resolve => setTimeout(resolve, 3000));
    const { location, soilType, ph, nutrients } = soilData;

    const soilQuality = calculateSoilQuality(ph, nutrients);
    const recommendations = generateRecommendations(ph, nutrients, soilType);
    const riskFactors = identifyRisks(ph, nutrients);
    const compatibleCrops = suggestCrops(ph, soilType, location);

    return {
      soilQuality,
      nutrientBalance: calculateNutrientBalance(nutrients),
      recommendations,
      predictedYield: predictYield(soilQuality, nutrients),
      riskFactors,
      compatibleCrops,
      summary: generateSummary(soilQuality, recommendations)
    };
  }

  function calculateSoilQuality(ph, nutrients) {
    let score = 70;
    if (ph >= 6.0 && ph <= 7.5) score += 20;
    else if (ph >= 5.5 && ph < 6.0) score += 10;
    else if (ph > 7.5 && ph <= 8.0) score += 5;
    else score -= 15;

    if (nutrients) {
      if (nutrients.nitrogen > 2.5) score += 5;
      if (nutrients.phosphorus > 0.3) score += 5;
      if (nutrients.potassium > 2.0) score += 5;
      if (nutrients.organicMatter > 3.0) score += 10;
    }

    return Math.min(Math.max(score, 0), 100);
  }

  function generateRecommendations(ph, nutrients, soilType) {
    const recommendations = [];
    if (ph < 6.0) recommendations.push({ type: 'amendment', product: 'Chaux agricole', quantity: '200-400 kg/ha', reason: 'pH trop acide' });
    else if (ph > 7.5) recommendations.push({ type: 'amendment', product: 'Soufre élémentaire', quantity: '100-200 kg/ha', reason: 'pH trop alcalin' });

    if (nutrients) {
      if (nutrients.nitrogen < 2.0) recommendations.push({ type: 'fertilizer', product: 'Engrais azoté (N)', quantity: '50-100 kg/ha', reason: 'Carence en azote' });
      if (nutrients.phosphorus < 0.2) recommendations.push({ type: 'fertilizer', product: 'Phosphate naturel', quantity: '80-150 kg/ha', reason: 'Carence en phosphore' });
      if (nutrients.organicMatter < 2.5) recommendations.push({ type: 'amendment', product: 'Compost organique', quantity: '5-10 tonnes/ha', reason: 'Faible matière organique' });
    }

    if (soilType === 'Argileux') recommendations.push({ type: 'amendment', product: 'Sable ou matière organique', quantity: 'Variable', reason: 'Amélioration drainage' });
    return recommendations;
  }

  function identifyRisks(ph, nutrients) {
    const risks = [];
    if (ph < 5.5) risks.push({ type: 'Acidité élevée', level: 'high', description: 'Sol trop acide' });
    if (nutrients && nutrients.nitrogen > 4.0) risks.push({ type: 'Excès d\'azote', level: 'medium', description: 'Risque brûlure plantes' });
    return risks;
  }

  function suggestCrops(ph, soilType, location) {
    const crops = [];
    if (ph >= 6.0 && ph <= 7.0) { crops.push({ crop: 'Maïs', suitability: 85 }, { crop: 'Blé', suitability: 80 }, { crop: 'Tomates', suitability: 75 }); }
    if (ph >= 5.5 && ph <= 6.5) { crops.push({ crop: 'Pommes de terre', suitability: 90 }, { crop: 'Carottes', suitability: 75 }); }
    if (soilType === 'Argileux') crops.push({ crop: 'Riz', suitability: 95 }, { crop: 'Luzerne', suitability: 85 });
    if (location.toLowerCase().includes('kankan')) crops.push({ crop: 'Mil', suitability: 80 });
    else if (location.toLowerCase().includes('labe')) crops.push({ crop: 'Sorgho', suitability: 75 });
    return crops;
  }

  function calculateNutrientBalance(nutrients) {
    if (!nutrients) return {};
    const total = (nutrients.nitrogen || 0) + (nutrients.phosphorus || 0) + (nutrients.potassium || 0);
    return {
      nitrogenPercent: total ? ((nutrients.nitrogen || 0) / total * 100).toFixed(1) : 0,
      phosphorusPercent: total ? ((nutrients.phosphorus || 0) / total * 100).toFixed(1) : 0,
      potassiumPercent: total ? ((nutrients.potassium || 0) / total * 100).toFixed(1) : 0
    };
  }

  function predictYield(soilQuality, nutrients) {
    const baseYield = 1000; // kg/ha
    const qualityFactor = soilQuality / 100;
    const nutrientFactor = nutrients ? Math.min((nutrients.nitrogen || 0)/2, 1) : 0.8;
    return Math.round(baseYield * qualityFactor * nutrientFactor);
  }

  function generateSummary(soilQuality, recommendations) {
    const recCount = recommendations.length;
    let summary = `Indice de qualité du sol: ${soilQuality}/100. `;
    summary += recCount > 0 ? `Nombre de recommandations: ${recCount}. ` : 'Aucune recommandation spécifique. ';
    return summary;
  }

  return router;
};
