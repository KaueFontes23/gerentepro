import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';

export const useDadosEmTempoReal = () => {
  const [configuracoes, setConfiguracoes] = useState<any[]>([]);
  const [descontos, setDescontos] = useState<any[]>([]);
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [registros, setRegistros] = useState<any[]>([]);
  const [turnos, setTurnos] = useState<any[]>([]);

  useEffect(() => {
    const user = auth.currentUser;

    if (!user) return; // Garante que só executa se o usuário estiver autenticado

    const uid = user.uid;

    const unsubConfiguracoes = onSnapshot(
      collection(db, `usuarios/${uid}/configuracoes`),
      (snapshot) => {
        setConfiguracoes(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      }
    );

    const unsubDescontos = onSnapshot(
      collection(db, `usuarios/${uid}/descontosRegistrados`),
      (snapshot) => {
        setDescontos(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      }
    );

    const unsubFuncionarios = onSnapshot(
      collection(db, `usuarios/${uid}/funcionarios`),
      (snapshot) => {
        setFuncionarios(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      }
    );

    const unsubRegistros = onSnapshot(
      collection(db, `usuarios/${uid}/registros`),
      (snapshot) => {
        setRegistros(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      }
    );

    const unsubTurnos = onSnapshot(
      collection(db, `usuarios/${uid}/turnosRegistrados`),
      (snapshot) => {
        setTurnos(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      }
    );

    return () => {
      unsubConfiguracoes();
      unsubDescontos();
      unsubFuncionarios();
      unsubRegistros();
      unsubTurnos();
    };
  }, []);

  return {
    configuracoes,
    descontos,
    funcionarios,
    registros,
    turnos
  };
};
