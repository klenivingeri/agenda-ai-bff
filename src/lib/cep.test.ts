import { afterEach, describe, expect, it, vi } from 'vitest'
import { buscarEnderecoPorCep, formatarCep, montarEndereco, soDigitosDoCep } from './cep.ts'

const responder = (corpo: unknown, ok = true) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 500, json: async () => corpo }))

afterEach(() => vi.unstubAllGlobals())

describe('cep', () => {
  it('limita a 8 dígitos e formata com hífen', () => {
    expect(soDigitosDoCep('01310-100 99')).toBe('01310100')
    expect(formatarCep('01310100')).toBe('01310-100')
    expect(formatarCep('0131')).toBe('0131')
  })

  it('monta o endereço sem partes vazias', () => {
    expect(montarEndereco({ logradouro: 'Av. Paulista', bairro: 'Bela Vista', localidade: 'São Paulo', uf: 'SP' })).toBe('Av. Paulista, Bela Vista, São Paulo - SP')
    expect(montarEndereco({ logradouro: '', bairro: '', localidade: 'Cidade Pequena', uf: 'MG' })).toBe('Cidade Pequena - MG')
  })

  it('coloca o número depois da rua', () => {
    expect(montarEndereco({ logradouro: 'Av. Paulista', numero: ' 1000 ', bairro: 'Bela Vista', localidade: 'São Paulo', uf: 'SP' })).toBe('Av. Paulista, 1000, Bela Vista, São Paulo - SP')
  })

  it('busca as partes do endereço no ViaCEP', async () => {
    responder({ cep: '01310-100', logradouro: 'Av. Paulista', bairro: 'Bela Vista', localidade: 'São Paulo', uf: 'SP' })
    expect(await buscarEnderecoPorCep('01310-100')).toEqual({ logradouro: 'Av. Paulista', bairro: 'Bela Vista', localidade: 'São Paulo', uf: 'SP' })
  })

  it('devolve null para CEP inexistente e lança se o serviço falha ou o CEP é curto', async () => {
    responder({ erro: true })
    expect(await buscarEnderecoPorCep('99999999')).toBeNull()
    responder({}, false)
    await expect(buscarEnderecoPorCep('01310100')).rejects.toThrow(/consultar o CEP/)
    await expect(buscarEnderecoPorCep('123')).rejects.toThrow(/8 dígitos/)
  })
})
