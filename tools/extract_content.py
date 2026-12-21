# -*- coding: utf-8 -*-
"""Builds js/data/content.js (note templates, risk factors, EBF questionnaire, milestones, links)
from the workbook (Spanish) plus English translations kept in this file.
Usage: python3 tools/extract_content.py path/to/Pediatria.xlsx
"""
import json, os, re, sys
import openpyxl

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
wb = openpyxl.load_workbook(SRC)
nb = wb['notas_b']
rf = wb['factores de riesgo']
lme = wb['lactancia materna exclusiva']
ped = wb['Pediatría']


def v(ws, c):
    return re.sub(r'[ \t]+', ' ', str(ws[c].value)).strip()


# The workbook's adolescent text ends with data of one specific patient (Hb/Hct values, school
# performance, deworming). Only the generic part is kept in the public template.
adol = v(nb, 'B4')
cut = adol.index('Hemoglobina y hematocrito realizadas')
adol = adol[:cut].strip()

templates = {
    'es': {
        'asiste': v(nb, 'C7'), 'enf': v(nb, 'C8'), 'antecedentes': v(nb, 'C9'), 'examen': v(nb, 'C10'),
        'alimBase': nb['C11'].value, 'alimLt6': nb['C12'].value, 'alim6a24': v(nb, 'C13'), 'alimGt24': v(nb, 'C14'),
    },
    'en': {
        'asiste': 'Attends accompanied by',
        'enf': 'for a comprehensive health promotion and prevention assessment in early childhood (growth and development). '
               'Caregiver reports the patient is asymptomatic, without persistent fever, weight loss, diarrhea, vomiting or other '
               'gastrointestinal symptoms, with bowel movements present, without cough or other respiratory symptoms, without urinary '
               'symptoms, with urine output present, without loss of consciousness, seizure episodes in the last 15 days, without '
               'neurological warning signs, with adequate oral tolerance and adequate sleep pattern.',
        'antecedentes': 'No perinatal or neonatal history (adequate birth weight, term gestational age, no neonatal hospitalization, '
                        'no perinatal pathology). No personal medical, hospital, surgical, pharmacological, allergic or transfusion history. '
                        'No exposure to tobacco smoke. Family history without relevant pathologies. No other risk factors identified.',
        'examen': 'On physical examination the patient is in good general condition, cooperative, interacts adequately with the examiner, '
                  'alert, active, reactive, afebrile, hydrated, hemodynamically stable, without respiratory distress, with normal oxygen '
                  'saturation, with adequate hygiene and personal presentation, without signs of abuse, without other positive findings on '
                  'physical examination. Genitals examined in the presence of the caregiver without abnormalities.',
        'alimBase': 'Feeding practices appropriate for age: ',
        'alimLt6': 'exclusive breastfeeding confirmed with the EBF questionnaire ',
        'alim6a24': 'breastfeeding and complementary feeding with consistency and frequency appropriate for age, with protein- and iron-rich '
                    'foods, without added salt or sugar, home micronutrient fortification at 6, 12 and 18 months',
        'alimGt24': 'varied and balanced diet (animal and plant protein, carbohydrates, unsaturated fats), with foods rich in iron, calcium '
                    'and vitamin D, water as the main drink and moderate salt and sugar',
    }
}
snippets = {
    'es': {'foods': v(nb, 'B2'), 'adolescent': adol},
    'en': {
        'foods': 'chicken, beef, pork, cauliflower, beets, fish, peas, creole potato, rice, mango, tangerine, banana, granadilla, orange, '
                 'tangerine, guava, apple, pear',
        'adolescent': 'no signs of abuse or violence, has an adequate family and social support network with no family dysfunction according to '
                      'the family APGAR, no danger signs, complete vaccination schedule for age (presents vaccination card), adequate hygiene '
                      'and personal presentation, adequate interaction with the interviewer, no abnormalities on physical examination, Tanner III. '
                      'Reports no sexual activity and no contraception, with adequate education on contraceptive methods and pregnancy prevention. '
                      'Considered a healthy adolescent for age. No risky sexual relations identified, so no screening is requested; no alcohol, '
                      'tobacco or psychoactive substance use (AUDIT and ASSIST not performed), low FINDRISC risk. RQC questionnaire without '
                      'abnormalities. Assessment of identity and autonomy completed.'
    }
}

# ---- risk factors (group title in column C with no checkbox in column B; items have a checkbox)
EN_GROUPS = ['Perinatal and neonatal history', 'Current health status and development',
             'Maternal factors and family health', 'Social vulnerability, protection and rights', 'Public health surveillance']
EN_ITEMS = [
    'Low birth weight (< 2,500 g)',
    'Prematurity (< 37 weeks)',
    'Neonatal hospitalization > 7 days',
    'Significant perinatal/neonatal pathology: perinatal asphyxia, persistent metabolic disorders, seizures, respiratory disorders, early neonatal sepsis not responding to first-line treatment, neonatal resuscitation, mechanical ventilation, neonatal surgery, renal replacement therapy, lumbar puncture or other invasive procedure',
    'Major or multiple congenital anomaly',
    'Positive screening/study or suspected genetic syndrome: congenital hypothyroidism, inborn errors of metabolism, hearing loss, visual problems, Down syndrome, intersex condition',
    'Chronic condition: neurological, cardiovascular, respiratory, metabolic, endocrine, gastrointestinal, renal or other',
    'Disability or high risk of developing one (anotia, anophthalmia, limb agenesis, metabolic workup for neurodegenerative disease)',
    'Suspected developmental problems (delay, dissociation, deviation, regression)',
    'Chronic pharmacological treatment',
    'Recurrent hospitalizations (> 3 per year), prolonged (> 2 weeks) or PICU admission',
    'Gestational complications affecting the child (fetal, perinatal, neonatal or first year of life)',
    'High-risk gestational/perinatal infection: syphilis, toxoplasmosis, rubella, cytomegalovirus, herpes virus, HIV, Zika',
    'Maternal postpartum depression',
    'Psychoactive substance use by the parents',
    'Parental mental illness affecting care',
    'Catastrophic illness or disability in parents or siblings that affects care (includes neoplasms and degenerative conditions)',
    'Victim of violence, abandonment, neglect or human rights violation',
    'Child living with an incarcerated mother',
    'Household in extreme poverty or homelessness',
    'Diagnosis of an event of public health interest (SIVIGILA)',
]
groups, cur, gi, ii = [], None, -1, 0
for r in range(2, 40):
    c = rf.cell(r, 3).value
    b = rf.cell(r, 2).value
    if c is None:
        continue
    if r == 2:
        continue                      # sheet title
    if b is None:                     # group header
        gi += 1
        cur = {'title': {'es': c.strip(), 'en': EN_GROUPS[gi]}, 'items': []}
        groups.append(cur)
    else:
        ii += 1
        cur['items'].append({'id': 'rf%d' % ii, 'es': re.sub(r'\s+', ' ', c).strip(), 'en': EN_ITEMS[ii - 1]})
assert gi == 4 and ii == len(EN_ITEMS), (gi, ii)

EN_LME = ['Did the child receive water, herbal water, juice or tea?',
          'Did the child receive formula milk?',
          'Did the child receive liquid or powdered milk (cow, goat, etc.)?',
          'Did the child receive foods such as thick soup, purée, porridge or solids?']
lme_q = [{'es': lme.cell(r, 2).value.strip(), 'en': EN_LME[r - 2]} for r in range(2, 6)]

EN_HITOS = [
    'Sitting without support: 3 months 24 days to 9 months 6 days',
    'Pulling to stand with help: 4 months 24 days to 11 months 12 days',
    'Crawling on hands and knees: 5 months 6 days to 13 months 15 days',
    'Walking with help: 6 months to 13 months 21 days',
    'Standing alone: 6 months 27 days to 16 months 27 days',
    'Walking alone: 8 months 6 days to 17 months 18 days',
]
hitos = [{'es': v(ped, 'B%d' % r), 'en': EN_HITOS[r - 31]} for r in range(31, 37)]

content = {
    'templates': templates, 'snippets': snippets, 'risk': groups, 'lme': lme_q, 'hitos': hitos,
    'links': {'vale': ped['B28'].hyperlink.target,
              'mchat': re.search(r'HYPERLINK\("([^"]+)"', ped['B4'].value).group(1)},
}
out = os.path.join(ROOT, 'js', 'data', 'content.js')
with open(out, 'w', encoding='utf-8') as f:
    f.write('/* AUTO-GENERATED by tools/extract_content.py */\n(function (g) { g.Pedi = g.Pedi || {}; Pedi.data = Pedi.data || {};\n')
    f.write('Pedi.data.content = ' + json.dumps(content, ensure_ascii=False, indent=1) + ';\n')
    f.write("})(typeof window !== 'undefined' ? window : globalThis);\n")
print('wrote', out, os.path.getsize(out))
