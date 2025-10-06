import http from 'k6/http';
import { check, sleep } from 'k6';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.2.0/index.js';

export const options = {
  stages: [
    { duration: '1m', target: 10 },
    { duration: '3m', target: 10 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<2000'],
  },
};

const BASE_URL = 'https://petstore.swagger.io/v2';

function generatePetId() {
  return randomIntBetween(1000, 9999);
}

export default function () {
  const petId = generatePetId();
  const headers = { 'Content-Type': 'application/json' };

  // 1. Añadir mascota
  const createPetPayload = JSON.stringify({
    id: petId,
    category: { id: 1, name: "dogs" },
    name: `PerroTest-${petId}`,
    photoUrls: ["https://example.com/dog.jpg"],
    tags: [{ id: 1, name: "friendly" }],
    status: "available"
  });

  const createResponse = http.post(`${BASE_URL}/pet`, createPetPayload, { headers });
  
  check(createResponse, {
    '✅ Crear mascota - status 200': (r) => r.status === 200,
    '✅ Crear mascota - ID correcto': (r) => JSON.parse(r.body).id === petId,
  });

  sleep(1);

  // 2. Consultar por ID
  const getResponse = http.get(`${BASE_URL}/pet/${petId}`);
  
  check(getResponse, {
    '✅ Consultar mascota - status 200': (r) => r.status === 200,
    '✅ Consultar mascota - nombre correcto': (r) => JSON.parse(r.body).name === `PerroTest-${petId}`,
  });

  sleep(1);

  // 3. Actualizar a "sold"
  const updatePetPayload = JSON.stringify({
    id: petId,
    category: { id: 1, name: "dogs" },
    name: `PerroVendido-${petId}`,
    photoUrls: ["https://example.com/dog.jpg"],
    tags: [{ id: 1, name: "sold" }],
    status: "sold"
  });

  const updateResponse = http.put(`${BASE_URL}/pet`, updatePetPayload, { headers });
  
  check(updateResponse, {
    '✅ Actualizar mascota - status 200': (r) => r.status === 200,
    '✅ Actualizar mascota - status sold': (r) => JSON.parse(r.body).status === "sold",
  });

  sleep(1);

  // 4. Consultar por status "sold"
  const getByStatusResponse = http.get(`${BASE_URL}/pet/findByStatus?status=sold`);
  
  check(getByStatusResponse, {
    '✅ Consultar por status - status 200': (r) => r.status === 200,
    '✅ Consultar por status - contiene mascota actualizada': (r) => {
      const pets = JSON.parse(r.body);
      return pets.some(pet => pet.id === petId);
    },
  });

  sleep(1);
}